/**
 * Ghép đôi hai chiều. Điểm mỗi chiều = tổng(trọng số × mức đạt) / tổng trọng số × 100.
 * Điểm cặp = căn bậc hai (A→B × B→A). Chỉ gợi ý khi điểm cặp ≥ match_threshold.
 * required: trọng số 3 và là điều kiện bắt buộc; important: 3; nice: 1.
 * Không hiển thị điểm cho hội viên (show_match_score=false); điểm chỉ dùng để sắp xếp.
 */

const LEVEL_WEIGHT = { required: 3, important: 3, nice: 1 };
const ZODIAC = [[1, 20, 'capricorn'], [2, 19, 'aquarius'], [3, 20, 'pisces'], [4, 20, 'aries'], [5, 21, 'taurus'], [6, 21, 'gemini'],
  [7, 22, 'cancer'], [8, 23, 'leo'], [9, 23, 'virgo'], [10, 23, 'libra'], [11, 22, 'scorpio'], [12, 22, 'sagittarius'], [12, 31, 'capricorn']];
const CHI = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];

function zodiacOf_(birth) {
  const m = String(birth || '').match(/^\d{4}-(\d{2})-(\d{2})/);
  if (!m) return '';
  const mo = +m[1], d = +m[2];
  for (let i = 0; i < ZODIAC.length; i++) if (mo < ZODIAC[i][0] || (mo === ZODIAC[i][0] && d <= ZODIAC[i][1])) return ZODIAC[i][2];
  return 'capricorn';
}
/** Con giáp theo năm âm lịch. Gần đúng: sinh trước 04/02 (Lập xuân) tính năm trước. Admin sửa tay nếu cần. */
function chiOf_(birth) {
  const m = String(birth || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  let y = +m[1];
  if (+m[2] === 1 || (+m[2] === 2 && +m[3] < 4)) y -= 1;
  return CHI[((y - 4) % 12 + 12) % 12];
}

/** Mức đạt (0, 0.5, 1) của một tiêu chí với hồ sơ đích. */
function criterionMatch_(key, c, t, neighbors) {
  const vals = (c.values || []).map(String);
  const inVals = v => vals.indexOf(String(v)) >= 0;
  const range = (x, near) => {
    if (x === null || x === '' || x === undefined || isNaN(Number(x))) return 0;
    x = Number(x);
    const lo = c.min !== undefined ? c.min : -Infinity, hi = c.max !== undefined ? c.max : Infinity;
    if (x >= lo && x <= hi) return 1;
    if (x >= lo - near && x <= hi + near) return 0.5;
    return 0;
  };
  switch (key) {
    case 'age': return range(t.age, 2);
    case 'height': return range(t.height_cm, 3);
    case 'province':
      if (!vals.length) return 1;
      if (inVals(t.province_code)) return 1;
      return vals.some(v => (neighbors[v] || []).indexOf(String(t.province_code)) >= 0) ? 0.5 : 0;
    case 'ward': return !vals.length || inVals(t.ward_code) ? 1 : 0;
    case 'education': case 'income': {
      const v = Number(key === 'education' ? t.education_tier : t.income_tier) || 0, mn = c.min || 0;
      return v >= mn ? 1 : (v === mn - 1 ? 0.5 : 0);
    }
    case 'traits': {
      const tt = parseJson_(t.traits, []).map(String);
      const n = vals.filter(v => tt.indexOf(v) >= 0).length;
      return n >= 2 || (vals.length === 1 && n === 1) ? 1 : (n === 1 ? 0.5 : 0);
    }
    case 'zodiac': return !vals.length || inVals(zodiacOf_(t.birth_date)) ? 1 : 0;
    case 'chi': return !vals.length || inVals(chiOf_(t.birth_date)) ? 1 : 0;
    case 'marital': case 'has_children': case 'job_group': case 'religion': case 'smoking':
      if (!vals.length) return 1;
      if (t[key] === '' || t[key] === undefined) return 0;
      return inVals(t[key]) ? 1 : 0;
    default: return 1;
  }
}

/** Điểm một chiều. Trả null nếu trượt tiêu chí bắt buộc. */
function scoreOneWay_(criteria, target, neighbors) {
  let wsum = 0, got = 0;
  const keys = Object.keys(criteria || {});
  for (let i = 0; i < keys.length; i++) {
    const c = criteria[keys[i]];
    const w = LEVEL_WEIGHT[c.level];
    if (!w) continue;
    const m = criterionMatch_(keys[i], c, target, neighbors);
    if (c.level === 'required' && m === 0) return null;
    wsum += w; got += w * m;
  }
  return wsum ? (got / wsum) * 100 : 100;
}

function seekingOk_(a, b) {
  const sa = parseJson_(a.seeking_genders, []);
  const sb = parseJson_(b.seeking_genders, []);
  return sa.indexOf(b.gender) >= 0 && sb.indexOf(a.gender) >= 0;
}

/** Điểm cặp, null nếu không hợp. a,b là hồ sơ đã kèm .age và .criteria */
function pairScore_(a, b, neighbors) {
  if (!seekingOk_(a, b)) return null;
  const ab = scoreOneWay_(a.criteria, b, neighbors);
  if (ab === null) return null;
  const ba = scoreOneWay_(b.criteria, a, neighbors);
  if (ba === null) return null;
  return Math.round(Math.sqrt(ab * ba));
}

function neighborsMap_() {
  const map = {};
  rows_('ProvinceNeighbors').forEach(r => { (map[String(r.province_code)] = map[String(r.province_code)] || []).push(String(r.neighbor_code)); });
  return map;
}

/** Danh sách hồ sơ đủ điều kiện xuất hiện trong gợi ý (đã duyệt, còn hạn, chưa khóa). */
function eligibleProfiles_() {
  const members = {};
  rows_('Members').forEach(m => { members[String(m.member_code)] = m; });
  const crit = {};
  rows_('Criteria').forEach(r => { crit[String(r.member_code)] = parseJson_(r.criteria_json, {}); });
  return rows_('Profiles').filter(p => {
    const m = members[String(p.member_code)];
    return p.review_status === 'approved' && m && isActiveMember_(m) && m.role === ROLE.MEMBER && hasCurrentTerms_(p.member_code);
  }).map(p => Object.assign({}, p, { member_code: String(p.member_code), age: ageFrom_(p.birth_date), criteria: crit[String(p.member_code)] || {} }));
}

/** Tính gợi ý cho một người (tối đa 100 người, điểm giảm dần). Không ghi Sheet. */
function computeSuggestions_(code, pool, neighbors) {
  const me = pool.find(p => p.member_code === String(code));
  const threshold = cfgNum_('match_threshold');
  let items = [];
  if (me) {
    pool.forEach(o => {
      if (o.member_code === me.member_code) return;
      const s = pairScore_(me, o, neighbors);
      if (s !== null && s >= threshold) items.push([o.member_code, s]);
    });
    items.sort((x, y) => y[1] - x[1]);
    items = items.slice(0, 100);
  }
  return items;
}

/** Ghi nhiều kết quả một lần: cột items_json/updated_at ghi cả cột, người mới nối thêm một khối. */
function saveSuggestions_(results) {
  const codes = Object.keys(results);
  if (!codes.length) return;
  invalidate_('Suggestions');
  const t = table_('Suggestions');
  const sh = sheet_('Suggestions');
  const now = nowIso_();
  const colItems = t.headers.indexOf('items_json'), colUpd = t.headers.indexOf('updated_at');
  const byCode = {};
  t.rows.forEach(r => { byCode[String(r.member_code)] = r; });
  const fresh = [];
  codes.forEach(c => {
    const json = JSON.stringify(results[c]);
    if (byCode[c]) { byCode[c].items_json = json; byCode[c].updated_at = now; }
    else fresh.push(c);
  });
  if (t.rows.length) {
    const lo = Math.min.apply(null, t.rows.map(r => r._row)), hi = Math.max.apply(null, t.rows.map(r => r._row));
    const sorted = {}; t.rows.forEach(r => { sorted[r._row] = r; });
    const block = [];
    for (let row = lo; row <= hi; row++) {
      const r = sorted[row];
      block.push(r ? [r.items_json, r.updated_at] : ['', '']);
    }
    if (colUpd === colItems + 1) sh.getRange(lo, colItems + 1, block.length, 2).setValues(block);
    else {
      sh.getRange(lo, colItems + 1, block.length, 1).setValues(block.map(x => [x[0]]));
      sh.getRange(lo, colUpd + 1, block.length, 1).setValues(block.map(x => [x[1]]));
    }
  }
  if (fresh.length) {
    const data = fresh.map(c => t.headers.map(h => h === 'member_code' ? c : h === 'items_json' ? JSON.stringify(results[c]) : h === 'updated_at' ? now : ''));
    sh.getRange(sh.getLastRow() + 1, 1, data.length, t.headers.length).setValues(data);
  }
  invalidate_('Suggestions');
}

/** Tính và ghi gợi ý cho một người (hồ sơ vừa duyệt, vừa sửa tiêu chí). */
function recomputeFor_(code, pool, neighbors) {
  pool = pool || eligibleProfiles_();
  neighbors = neighbors || neighborsMap_();
  const items = computeSuggestions_(code, pool, neighbors);
  const res = {}; res[String(code)] = items;
  saveSuggestions_(res);
  return items;
}

/** Thẻ hồ sơ hiển thị khi CHƯA kết nối. Không có tên, SĐT, ảnh gốc. */
function cardOf_(p, score, viewerProfile) {
  const photo = find_('Photos', x => String(x.member_code) === String(p.member_code) && Number(x.position) === 1);
  const mode = p.photo_visibility || 'blur';
  const card = {
    member_code: String(p.member_code),
    age: ageFrom_(p.birth_date),
    birth_year: birthYear_(p.birth_date),
    gender: p.gender,
    province_code: String(p.province_code || ''),
    ward_code: String(p.ward_code || ''),
    job_group: p.job_group || '',
    bio: p.bio || '',
    photo_mode: mode,
    photo_url: photo ? publicUrl_(mode === 'light' ? photo.blur_light_file_id : photo.blur_file_id) : '',
    same_province: !!(viewerProfile && String(viewerProfile.province_code) === String(p.province_code)),
  };
  if (bool_(cfg_('show_match_score')) && score !== undefined) card.score = score;
  return card;
}

/** match.list: thẻ gợi ý, 20 thẻ/trang, lọc theo giới tính, tuổi, tỉnh, xã, thông tin khác. */
function apiMatchList_(ctx, data) {
  const me = profileOf_(ctx.code);
  if (!me || me.review_status !== 'approved') throw apiError_('PROFILE_NOT_APPROVED', 'Hồ sơ của bạn chưa được duyệt');
  const quota = quotaOf_(ctx.member);
  if (quota.connections_left <= 0) return { items: [], total: 0, quota: quota, limit_reached: true };

  const row = byKey_('Suggestions', 'member_code', ctx.code);
  let items = row ? parseJson_(row.items_json, []) : recomputeFor_(ctx.code);
  const f = data.filters || {};
  const exclude = excludedFor_(ctx.code);
  const profiles = {};
  rows_('Profiles').forEach(p => { profiles[String(p.member_code)] = p; });
  const members = {};
  rows_('Members').forEach(m => { members[String(m.member_code)] = m; });

  items = items.filter(([code]) => {
    const p = profiles[code], m = members[code];
    if (!p || !m || p.review_status !== 'approved' || !isActiveMember_(m) || exclude[code]) return false;
    const q = quotaOf_(m);
    if (q.connections_left <= 0 || q.received_today >= cfgNum_('invites_received_per_day')) return false;
    const age = ageFrom_(p.birth_date);
    if (f.gender && p.gender !== f.gender) return false;
    if (f.age_min && age < Number(f.age_min)) return false;
    if (f.age_max && age > Number(f.age_max)) return false;
    if (f.birth_year && birthYear_(p.birth_date) !== Number(f.birth_year)) return false;
    if (f.province_code && String(p.province_code) !== String(f.province_code)) return false;
    if (f.ward_code && String(p.ward_code) !== String(f.ward_code)) return false;
    if (f.job_group && p.job_group !== f.job_group) return false;
    if (f.marital && p.marital !== f.marital) return false;
    if (f.education_min && Number(p.education_tier) < Number(f.education_min)) return false;
    if (f.keyword) {
      const kw = stripVn_(f.keyword);
      if (stripVn_([p.bio, p.job_title].join(' ')).indexOf(kw) < 0) return false;
    }
    return true;
  });
  const page = Math.max(1, Number(data.page) || 1);
  const slice = items.slice((page - 1) * 20, page * 20);
  return { items: slice.map(([code, score]) => cardOf_(profiles[code], score, me)), total: items.length, page: page, quota: quota };
}

/** Những người không được hiện với viewer: đã chặn, đã kết nối, đang có lời mời chờ, vừa bị từ chối. */
function excludedFor_(code) {
  const ex = {};
  rows_('Blocks').forEach(b => {
    if (String(b.blocker_code) === code) ex[String(b.blocked_code)] = 1;
    if (String(b.blocked_code) === code) ex[String(b.blocker_code)] = 1;
  });
  rows_('Connections').forEach(c => {
    if (String(c.code_a) === code) ex[String(c.code_b)] = 1;
    if (String(c.code_b) === code) ex[String(c.code_a)] = 1;
  });
  const cooldown = cfgNum_('decline_cooldown_days') * 864e5;
  rows_('Invitations').forEach(i => {
    const mine = String(i.from_code) === code, theirs = String(i.to_code) === code;
    if (!mine && !theirs) return;
    const other = mine ? String(i.to_code) : String(i.from_code);
    if (i.status === 'pending') ex[other] = 1;
    if (i.status === 'declined' && mine && Date.now() - parseIso_(i.responded_at).getTime() < cooldown) ex[other] = 1;
  });
  return ex;
}
