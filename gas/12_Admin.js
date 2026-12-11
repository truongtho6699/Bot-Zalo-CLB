/** Khách đăng ký và các thao tác quản trị (CTV, admin, owner). */

function actor_(ctx) { return ctx.code || ctx.zaloId; }

/** lead.create: khách để lại thông tin và ảnh. */
function apiLeadCreate_(ctx, data) {
  if (memberByZalo_(ctx.zaloId)) throw apiError_('VALIDATION', 'Bạn đã là hội viên');
  if (!data.full_name) throw apiError_('VALIDATION', 'Nhập họ tên');
  let phone = normalizePhone_(data.phone);
  if (!phone && data.access_token && data.phone_token) phone = zaloPhone_(data.access_token, data.phone_token);
  if (!phone) throw apiError_('VALIDATION', 'Cần số điện thoại');
  if (!data.consent) throw apiError_('CONSENT_REQUIRED', 'Cần đồng ý xử lý thông tin đăng ký');
  let photoId = '';
  if (data.photo) photoId = saveImage_(subFolder_(photoRoot_(), 'Leads'), 'lead_' + phone + '_' + Date.now(), data.photo);
  const existing = find_('Leads', r => String(r.zalo_id) === ctx.zaloId);
  const fields = { phone: phone, full_name: String(data.full_name).slice(0, 80), gender: data.gender || '', province_code: data.province_code || '',
    need: String(data.need || '').slice(0, 500), package_interest: data.package_interest || '' };
  if (photoId) fields.photo_file_id = photoId;
  if (existing) update_('Leads', existing, fields);
  else insert_('Leads', Object.assign({ lead_id: newId_('L'), zalo_id: ctx.zaloId, status: 'new' }, fields));
  insert_('Consents', { member_code: 'lead:' + ctx.zaloId, doc_type: 'lead_data', version: cfg_('terms_version'), accepted_at: nowIso_() });
  return { ok: true };
}

function apiAdminLeadList_(ctx, data) {
  const isCtv = ctx.role === ROLE.CTV;
  return filter_('Leads', l => (!data.status || l.status === data.status) && (!isCtv || !l.assignee || String(l.assignee) === ctx.code))
    .sort((a, b) => String(b.created_at).localeCompare(a.created_at)).slice(0, 200)
    .map(l => Object.assign(pick_(l, ['lead_id', 'phone', 'full_name', 'gender', 'province_code', 'need', 'package_interest', 'status', 'assignee', 'note', 'created_at']),
      { has_photo: !!l.photo_file_id }));
}

function apiAdminLeadUpdate_(ctx, data) {
  const l = byKey_('Leads', 'lead_id', data.lead_id);
  if (!l) throw apiError_('VALIDATION', 'Không tìm thấy khách');
  const patch = pick_(data, ['status', 'note']);
  if (data.assignee !== undefined && ADMIN_ROLES.indexOf(ctx.role) >= 0) patch.assignee = data.assignee;
  update_('Leads', l, patch);
  log_(actor_(ctx), 'lead.update', l.lead_id, patch);
  return { ok: true };
}

function apiAdminReviewList_() {
  return filter_('Profiles', p => p.review_status === 'pending').map(p => {
    const m = memberByCode_(p.member_code) || {};
    return Object.assign(profileOut_(p), { full_name: m.full_name || '', phone: m.phone || '', age: ageFrom_(p.birth_date),
      photos: photosOf_(p.member_code).map(photoOut_) });
  });
}

function apiAdminReviewDecide_(ctx, data) {
  const p = profileOf_(data.member_code);
  if (!p) throw apiError_('VALIDATION', 'Không tìm thấy hồ sơ');
  if (data.approve) {
    update_('Profiles', p, { review_status: 'approved', reject_reason: '', reviewed_by: actor_(ctx), reviewed_at: nowIso_() });
    queueRecompute_(p.member_code);
    queueNotify_(p.member_code, 'review_approved', {});
  } else {
    if (!data.reason) throw apiError_('VALIDATION', 'Nhập lý do để hội viên sửa');
    update_('Profiles', p, { review_status: 'rejected', reject_reason: String(data.reason).slice(0, 300), reviewed_by: actor_(ctx), reviewed_at: nowIso_() });
    queueNotify_(p.member_code, 'review_rejected', { reason: data.reason });
  }
  log_(actor_(ctx), 'review', p.member_code, data.approve ? 'approve' : data.reason);
  return { ok: true };
}

function apiAdminMemberSearch_(ctx, data) {
  const q = stripVn_(data.q || '').trim();
  const all = rows_('Members').slice();
  if (!q) all.reverse(); // chưa nhập từ khóa: hội viên mới nhất trước
  return all.filter(m => !m.deleted_at && (!q || String(m.member_code) === q || stripVn_(m.full_name).indexOf(q) >= 0 || String(m.phone).indexOf(q) >= 0))
    .slice(0, 50).map(m => Object.assign(pick_(m, ['member_code', 'full_name', 'phone', 'gender', 'role', 'status', 'expires_at']),
      { active: isActiveMember_(m), profile_status: (profileOf_(m.member_code) || {}).review_status || 'none' }));
}

function memberStats_(m) {
  const code = String(m.member_code);
  const sent = filter_('Invitations', i => String(i.from_code) === code);
  const q = quotaOf_(m);
  return {
    invites_sent: sent.length,
    invites_declined: sent.filter(i => i.status === 'declined').length,
    invites_received: filter_('Invitations', i => String(i.to_code) === code).length,
    connections: q.connections_used + '/' + q.connections_max,
    quota_label: q.connections_left <= 0 ? 'đã hết lượt' : (q.near_limit ? 'sắp hết lượt' : ''),
  };
}

function apiAdminMemberStats_(ctx, data) {
  const m = memberByCode_(data.member_code);
  if (!m) throw apiError_('VALIDATION', 'Không tìm thấy hội viên');
  return memberStats_(m);
}

function apiAdminMemberGet_(ctx, data) {
  const m = memberByCode_(data.member_code);
  if (!m) throw apiError_('VALIDATION', 'Không tìm thấy hội viên');
  return {
    member: pick_(m, ['member_code', 'full_name', 'phone', 'gender', 'role', 'status', 'package_code', 'expires_at', 'bonus_connections', 'activated_at', 'locked_reason']),
    linked: !!m.zalo_id,
    profile: profileOut_(profileOf_(m.member_code)),
    photos: photosOf_(m.member_code).map(photoOut_),
    stats: memberStats_(m),
    subscriptions: filter_('Subscriptions', s => String(s.member_code) === String(m.member_code)),
  };
}

function packageOf_(code) {
  const p = byKey_('Packages', 'package_code', code);
  if (!p) throw apiError_('VALIDATION', 'Không có gói ' + code);
  return p;
}

/** Nâng khách lên hội viên (lead_id) hoặc gia hạn hội viên (member_code) theo gói. */
function apiAdminMemberGrant_(ctx, data) {
  const pkg = packageOf_(data.package_code);
  let m;
  if (data.lead_id) {
    const l = byKey_('Leads', 'lead_id', data.lead_id);
    if (!l) throw apiError_('VALIDATION', 'Không tìm thấy khách');
    if (memberByZalo_(l.zalo_id)) throw apiError_('VALIDATION', 'Khách này đã là hội viên');
    m = insert_('Members', { member_code: nextMemberCode_(), zalo_id: l.zalo_id, role: ROLE.MEMBER, status: 'active', full_name: l.full_name,
      phone: l.phone, gender: l.gender, bonus_connections: 0, activated_at: nowIso_() });
    update_('Leads', l, { status: 'won' });
  } else {
    m = memberByCode_(data.member_code);
    if (!m) throw apiError_('VALIDATION', 'Không tìm thấy hội viên');
  }
  const expires = addDaysTo_(m.expires_at, Number(pkg.days));
  update_('Members', m, { package_code: pkg.package_code, expires_at: expires, status: m.status === 'locked' ? 'locked' : 'active' });
  insert_('Subscriptions', { sub_id: newId_('S'), member_code: m.member_code, package_code: pkg.package_code, start_at: nowIso_(), expires_at: expires,
    amount: data.amount || pkg.price, granted_by: actor_(ctx) });
  log_(actor_(ctx), 'grant', m.member_code, pkg.package_code);
  return { member_code: String(m.member_code), expires_at: expires };
}

/** Tạo sẵn hồ sơ + mã kích hoạt cho người chưa dùng Mini App. */
function apiAdminMemberCreate_(ctx, data) {
  if (!data.full_name) throw apiError_('VALIDATION', 'Nhập họ tên');
  const pkg = data.package_code ? packageOf_(data.package_code) : null;
  const m = insert_('Members', { member_code: nextMemberCode_(), role: ROLE.MEMBER, status: 'active', full_name: data.full_name,
    phone: normalizePhone_(data.phone), gender: data.gender || '', bonus_connections: 0,
    package_code: pkg ? pkg.package_code : '', expires_at: pkg ? addDaysIso_(Number(pkg.days)) : '' });
  const code = createActivationCode_(m.member_code, cfgNum_('activation_code_days'), actor_(ctx));
  const msg = activationMessage_(m.full_name, m.member_code, code);
  log_(actor_(ctx), 'member.create', m.member_code, '');
  return { member_code: String(m.member_code), activation_code: code, message: msg };
}

function activationMessage_(name, memberCode, code) {
  return 'Chào ' + (name || 'bạn') + ', ' + cfg_('club_name') + ' gửi bạn mã kích hoạt hội viên #' + memberCode + ': ' + code +
    '. Mở Mini App ' + (cfg_('mini_app_url') || '') + ', chọn "Tôi có mã kích hoạt" và nhập mã. Mã dùng một lần.';
}

function apiAdminMemberLock_(ctx, data) {
  const m = memberByCode_(data.member_code); if (!m) throw apiError_('VALIDATION', 'Không tìm thấy');
  update_('Members', m, { status: 'locked', locked_reason: String(data.reason || '').slice(0, 200) });
  deleteRows_('Sessions', s => String(s.member_code) === String(m.member_code) || (m.zalo_id && String(s.zalo_id) === String(m.zalo_id)));
  log_(actor_(ctx), 'lock', m.member_code, data.reason);
  return { ok: true };
}
function apiAdminMemberUnlock_(ctx, data) {
  const m = memberByCode_(data.member_code); if (!m) throw apiError_('VALIDATION', 'Không tìm thấy');
  update_('Members', m, { status: 'active', locked_reason: '' });
  log_(actor_(ctx), 'unlock', m.member_code, '');
  return { ok: true };
}
/** Gỡ liên kết Zalo khi hội viên đổi tài khoản Zalo; trả mã kích hoạt mới. */
function apiAdminMemberUnlink_(ctx, data) {
  const m = memberByCode_(data.member_code); if (!m) throw apiError_('VALIDATION', 'Không tìm thấy');
  update_('Members', m, { zalo_id: '' });
  deleteRows_('Sessions', s => String(s.member_code) === String(m.member_code) || (m.zalo_id && String(s.zalo_id) === String(m.zalo_id)));
  const ch = channelOf_(m.member_code); if (ch) update_('NotifyChannels', ch, { chat_id: '', status: 'disabled' });
  const code = createActivationCode_(m.member_code, cfgNum_('activation_code_days'), actor_(ctx));
  log_(actor_(ctx), 'unlink', m.member_code, '');
  return { activation_code: code, message: activationMessage_(m.full_name, m.member_code, code) };
}
function apiAdminMemberBonus_(ctx, data) {
  const m = memberByCode_(data.member_code); if (!m) throw apiError_('VALIDATION', 'Không tìm thấy');
  const add = Number(data.add) || 0;
  if (add < 1 || add > 10) throw apiError_('VALIDATION', 'Số lượt cộng thêm từ 1 đến 10');
  update_('Members', m, { bonus_connections: (Number(m.bonus_connections) || 0) + add });
  log_(actor_(ctx), 'bonus', m.member_code, add);
  return { bonus_connections: m.bonus_connections, quota: quotaOf_(m) };
}

function apiAdminReportList_() {
  return filter_('Reports', r => r.status === 'open').sort((a, b) => String(b.created_at).localeCompare(a.created_at));
}
function apiAdminReportResolve_(ctx, data) {
  const r = byKey_('Reports', 'report_id', data.report_id); if (!r) throw apiError_('VALIDATION', 'Không tìm thấy');
  if (data.action === 'lock') apiAdminMemberLock_(ctx, { member_code: r.target_code, reason: 'Báo cáo ' + r.report_id + ': ' + (data.note || r.reason) });
  update_('Reports', r, { status: data.action === 'lock' ? 'locked' : 'dismissed', handled_by: actor_(ctx), handled_at: nowIso_() });
  return { ok: true };
}

function apiAdminRoleSet_(ctx, data) {
  if ([ROLE.MEMBER, ROLE.CTV, ROLE.ADMIN].indexOf(data.role) < 0) throw apiError_('VALIDATION', 'Vai trò không hợp lệ');
  const m = memberByCode_(data.member_code); if (!m) throw apiError_('VALIDATION', 'Không tìm thấy');
  update_('Members', m, { role: data.role });
  log_(actor_(ctx), 'role.set', m.member_code, data.role);
  return { ok: true };
}

/**
 * admin.member.export: xuất toàn bộ dữ liệu của một hội viên (quyền truy cập dữ liệu theo Luật BVDLCN 91/2025).
 * Ghi file JSON riêng tư vào thư mục CLB_Exports trên Drive của CLB, trả link để admin gửi cho người yêu cầu.
 */
function apiAdminMemberExport_(ctx, data) {
  const code = String(data.member_code || '');
  const m = byKey_('Members', 'member_code', code);
  if (!m) throw apiError_('VALIDATION', 'Không tìm thấy hội viên');
  const strip = r => { const o = Object.assign({}, r); delete o._row; return o; };
  const mine = (tab, keys) => filter_(tab, r => keys.some(k => String(r[k]) === code)).map(strip);
  const out = {
    exported_at: nowIso_(), exported_by: ctx.code, club: cfg_('club_name'),
    member: strip(m),
    profile: profileOf_(code) ? strip(profileOf_(code)) : null,
    criteria: criteriaOf_(code),
    photos: mine('Photos', ['member_code']).map(p => ({ position: p.position, created_at: p.created_at })),
    consents: mine('Consents', ['member_code']),
    subscriptions: mine('Subscriptions', ['member_code']),
    invitations: mine('Invitations', ['from_code', 'to_code']),
    connections: mine('Connections', ['code_a', 'code_b']),
    blocks: mine('Blocks', ['blocker_code']),
    reports_made: mine('Reports', ['reporter_code']),
    event_registrations: mine('EventRegistrations', ['member_code']),
    notify_channel: mine('NotifyChannels', ['member_code']).map(c => ({ status: c.status, linked_at: c.linked_at })),
    leads: m.zalo_id ? filter_('Leads', l => String(l.zalo_id) === String(m.zalo_id)).map(strip) : [],
  };
  const folder = subFolder_(DriveApp.getRootFolder(), 'CLB_Exports');
  const file = folder.createFile(Utilities.newBlob(JSON.stringify(out, null, 2), 'application/json',
    'du-lieu-ho-so-' + code + '-' + todayVn_() + '.json'));
  log_(ctx.code, 'member.export', code, file.getId());
  return { file_id: file.getId(), url: file.getUrl(), name: file.getName() };
}

/** admin.photo.blurQueue: ảnh chính chưa có bản mờ (hội viên cũ nhập từ dữ liệu CLB). */
function apiAdminBlurQueue_(ctx, data) {
  const list = filter_('Photos', p => Number(p.position) === 1 && p.original_file_id && (!p.blur_file_id || !p.blur_light_file_id));
  return { total: list.length, items: list.slice(0, Number(data.limit) || 20).map(p => ({ photo_id: p.photo_id, member_code: String(p.member_code) })) };
}

/** admin.photo.setBlur: lưu bản mờ 90% và mờ nhẹ 30% do app tạo từ ảnh gốc. */
function apiAdminSetBlur_(ctx, data) {
  const r = byKey_('Photos', 'photo_id', data.photo_id);
  if (!r || Number(r.position) !== 1) throw apiError_('VALIDATION', 'Không tìm thấy ảnh chính');
  if (!data.blur || !data.blur_light) throw apiError_('VALIDATION', 'Thiếu bản mờ');
  const root = photoRoot_();
  const blur = saveImage_(subFolder_(root, 'Blur'), r.member_code + '_blur_' + Date.now(), data.blur);
  const light = saveImage_(subFolder_(root, 'BlurLight'), r.member_code + '_light_' + Date.now(), data.blur_light);
  makePublic_(blur); makePublic_(light);
  trashFile_(r.blur_file_id); trashFile_(r.blur_light_file_id);
  update_('Photos', r, { blur_file_id: blur, blur_light_file_id: light });
  log_(ctx.code, 'photo.setBlur', r.member_code, r.photo_id);
  return { ok: true };
}

/** admin.summary: số việc đang chờ để hiện trên trang Quản trị. */
function apiAdminSummary_(ctx) {
  const admin = [ROLE.ADMIN, ROLE.OWNER].indexOf(ctx.role) >= 0;
  return {
    review: filter_('Profiles', p => p.review_status === 'pending').length,
    leads: filter_('Leads', l => l.status === 'new').length,
    reports: admin ? filter_('Reports', r => r.status === 'open').length : 0,
    blur: admin ? filter_('Photos', p => Number(p.position) === 1 && p.original_file_id && (!p.blur_file_id || !p.blur_light_file_id)).length : 0,
    stats_url: admin && cfg_('stats_spreadsheet_id') ? 'https://docs.google.com/spreadsheets/d/' + cfg_('stats_spreadsheet_id') + '/edit' : '',
  };
}
