/** Điều khoản, hồ sơ, tiêu chí. */

const PROFILE_FIELDS = ['display_name', 'gender', 'seeking_genders', 'birth_date', 'province_code', 'ward_code',
  'height_cm', 'marital', 'has_children', 'job_group', 'job_title', 'income_tier', 'education_tier', 'traits',
  'religion', 'smoking', 'drinking', 'relocate', 'want_kids', 'bio', 'photo_visibility', 'zalo_phone'];
const GENDERS = ['male', 'female'];
const PHOTO_MODES = ['blur', 'light', 'public'];
const LEVELS = ['required', 'important', 'nice', 'none'];

function apiConsentAccept_(ctx, data) {
  const docs = data.docs || ['terms', 'privacy', 'sensitive_data'];
  const ver = cfg_('terms_version');
  docs.forEach(d => {
    if (!find_('Consents', r => String(r.member_code) === ctx.code && r.doc_type === d && String(r.version) === ver)) {
      insert_('Consents', { member_code: ctx.code, doc_type: d, version: ver, accepted_at: nowIso_() });
    }
  });
  return { ok: true, version: ver };
}

function profileOf_(code) { return byKey_('Profiles', 'member_code', code); }
function criteriaOf_(code) {
  const r = byKey_('Criteria', 'member_code', code);
  return r ? parseJson_(r.criteria_json, {}) : {};
}

function profileOut_(p) {
  if (!p) return null;
  const o = pick_(p, PROFILE_FIELDS.concat(['member_code', 'review_status', 'reject_reason']));
  o.seeking_genders = parseJson_(p.seeking_genders, []);
  o.traits = parseJson_(p.traits, []);
  return o;
}

function apiProfileMe_(ctx) {
  const p = profileOf_(ctx.code);
  return {
    profile: profileOut_(p),
    criteria: criteriaOf_(ctx.code),
    photos: photosOf_(ctx.code).map(photoOut_),
    account: accountInfo_(ctx.zaloId),
  };
}

function apiProfileSave_(ctx, data) {
  const input = data.profile || {};
  const patch = {};
  PROFILE_FIELDS.forEach(f => { if (input[f] !== undefined) patch[f] = input[f]; });

  if (patch.gender !== undefined && patch.gender !== '' && GENDERS.indexOf(patch.gender) < 0) throw apiError_('VALIDATION', 'Giới tính chỉ có Nam hoặc Nữ');
  if (patch.seeking_genders !== undefined) {
    const sg = (Array.isArray(patch.seeking_genders) ? patch.seeking_genders : [patch.seeking_genders]).filter(g => GENDERS.indexOf(g) >= 0);
    patch.seeking_genders = JSON.stringify(sg);
  }
  if (patch.birth_date !== undefined && patch.birth_date !== '') {
    const age = ageFrom_(patch.birth_date);
    if (age === null) throw apiError_('VALIDATION', 'Ngày sinh không hợp lệ');
    if (age < 18) throw apiError_('VALIDATION', 'Hội viên phải từ đủ 18 tuổi');
  }
  if (patch.photo_visibility !== undefined && PHOTO_MODES.indexOf(patch.photo_visibility) < 0) throw apiError_('VALIDATION', 'Chế độ ảnh không hợp lệ');
  if (patch.bio !== undefined) {
    patch.bio = String(patch.bio).trim();
    if (patch.bio.length > 200) throw apiError_('VALIDATION', 'Đoạn giới thiệu tối đa 200 ký tự');
    const bad = messageViolation_(patch.bio);
    if (bad) throw apiError_('MESSAGE_REJECTED', 'Đoạn giới thiệu không được chứa ' + bad);
  }
  if (patch.zalo_phone !== undefined && patch.zalo_phone !== '') {
    const ph = normalizePhone_(patch.zalo_phone);
    if (!ph) throw apiError_('VALIDATION', 'Số điện thoại Zalo không hợp lệ');
    patch.zalo_phone = ph;
  }
  if (patch.traits !== undefined) patch.traits = JSON.stringify(Array.isArray(patch.traits) ? patch.traits.slice(0, 5) : []);
  if (patch.height_cm !== undefined && patch.height_cm !== '') patch.height_cm = Number(patch.height_cm) || '';

  let p = profileOf_(ctx.code);
  if (!p) {
    p = insert_('Profiles', Object.assign({ member_code: ctx.code, review_status: 'draft', photo_visibility: 'blur' }, patch));
  } else {
    update_('Profiles', p, patch);
  }
  if (patch.gender) update_('Members', ctx.member, { gender: patch.gender });

  if (data.criteria) saveCriteria_(ctx.code, data.criteria);

  // submit của các bản Mini App cũ vẫn được hỗ trợ; mọi hội viên dùng cùng quy tắc.
  const missing = profileMissing_(p, photosOf_(ctx.code));
  refreshProfileCompletion_(ctx.code, p, missing);
  if (data.submit && missing.length) throw apiError_('VALIDATION', 'Còn thiếu hoặc chưa hợp lệ: ' + missing.join(', '));
  return apiProfileMe_(ctx);
}

/** Tiêu chí: {key: {level, min, max, values}} */
function saveCriteria_(code, criteria) {
  const clean = {};
  Object.keys(criteria || {}).forEach(k => {
    const c = criteria[k] || {};
    const level = LEVELS.indexOf(c.level) >= 0 ? c.level : 'nice';
    if (level === 'none') return;
    const o = { level: level };
    if (c.min !== undefined && c.min !== '') o.min = Number(c.min);
    if (c.max !== undefined && c.max !== '') o.max = Number(c.max);
    if (Array.isArray(c.values)) o.values = c.values.map(String).slice(0, 40);
    clean[k] = o;
  });
  const r = byKey_('Criteria', 'member_code', code);
  const json = JSON.stringify(clean);
  if (r) update_('Criteria', r, { criteria_json: json }); else insert_('Criteria', { member_code: code, criteria_json: json });
}

/** Đánh dấu cần tính lại gợi ý (job sẽ tính). */
function queueRecompute_(code) {
  const cache = CacheService.getScriptCache();
  const list = parseJson_(cache.get('recompute_queue'), []);
  if (list.indexOf(String(code)) < 0) list.push(String(code));
  cache.put('recompute_queue', JSON.stringify(list.slice(-500)), 21600);
}

/** Kiểm tra điều kiện hoàn thiện để tự sử dụng, không xác minh danh tính/ảnh. */
function profileMissing_(p, photos) {
  const missing = [];
  if (!String(p.display_name || '').trim()) missing.push('Tên hiển thị');
  if (GENDERS.indexOf(p.gender) < 0) missing.push('Giới tính');
  const sg = parseJson_(p.seeking_genders, []);
  if (!Array.isArray(sg) || !sg.some(g => GENDERS.indexOf(g) >= 0)) missing.push('Giới tính muốn làm quen');
  const age = ageFrom_(p.birth_date);
  if (age === null || age < 18) missing.push('Ngày sinh (từ đủ 18 tuổi)');
  if (!p.province_code) missing.push('Tỉnh/thành');
  if (!normalizePhone_(p.zalo_phone)) missing.push('Số Zalo');
  if (!photos.some(x => Number(x.position) === 1 && x.original_file_id)) missing.push('Ảnh chính');
  if (p.bio && (String(p.bio).length > 200 || messageViolation_(String(p.bio)))) missing.push('Giới thiệu hợp lệ');
  return missing;
}
/** Giữ approved làm mã tương thích API cũ: nghĩa mới là đủ thông tin, không phải Admin duyệt. */
function refreshProfileCompletion_(code, profile, missing) {
  const p = profile || profileOf_(code);
  if (!p) return 'none';
  const problems = missing || profileMissing_(p, photosOf_(code));
  const next = problems.length ? 'draft' : 'approved';
  if (p.review_status !== next) {
    update_('Profiles', p, { review_status: next, reject_reason: '' });
    log_(code, 'profile.completion', code, next);
  }
  // Hàng đợi làm mới cả khi chuyển sang bản nháp để loại khỏi gợi ý.
  queueRecompute_(code);
  return next;
}
