/** Kết nối, hồ sơ đầy đủ, chặn, báo cáo, xóa tài khoản. */

function apiConnList_(ctx) {
  const list = filter_('Connections', c => String(c.code_a) === ctx.code || String(c.code_b) === ctx.code)
    .sort((a, b) => String(b.created_at).localeCompare(a.created_at));
  const me = profileOf_(ctx.code);
  return {
    items: list.map(c => {
      const other = String(c.code_a) === ctx.code ? String(c.code_b) : String(c.code_a);
      const p = profileOf_(other);
      return { conn_id: c.conn_id, status: c.status, created_at: c.created_at, member_code: other,
        display_name: c.status === 'active' && p ? p.display_name : '', card: p ? cardOf_(p, undefined, me) : null };
    }),
    quota: quotaOf_(ctx.member),
  };
}

/** Hồ sơ đầy đủ: chỉ khi hai bên đang kết nối (hoặc CTV/admin). Có link mở chat Zalo. */
function apiConnProfile_(ctx, data) {
  const other = String(data.member_code || '');
  const staff = STAFF_ROLES.indexOf(ctx.role) >= 0 && (!isReviewer_(ctx) || inSandbox_(other));
  if (!staff && !activeConnection_(ctx.code, other)) throw apiError_('NOT_CONNECTED', 'Hai bạn chưa kết nối');
  const p = profileOf_(other);
  if (!p) throw apiError_('VALIDATION', 'Không tìm thấy hồ sơ');
  const out = profileOut_(p);
  out.age = ageFrom_(p.birth_date);
  out.zodiac = zodiacOf_(p.birth_date);
  out.chi = chiOf_(p.birth_date);
  out.ward_label = wardLabel_(p.ward_code);
  out.zalo_link = p.zalo_phone ? 'https://zalo.me/' + p.zalo_phone : '';
  out.photos = photosOf_(other).map(x => ({ position: Number(x.position), blur_url: (x.blur_light_file_id || x.blur_file_id) ? publicUrl_(x.blur_light_file_id || x.blur_file_id) : '' }));
  out.viewer = ctx.code;
  return out;
}

function apiConnCancel_(ctx, data) {
  const c = activeConnection_(ctx.code, data.member_code);
  if (!c) throw apiError_('NOT_CONNECTED', 'Không có kết nối đang hoạt động');
  update_('Connections', c, { status: 'cancelled', cancelled_by: ctx.code, cancelled_at: nowIso_() });
  log_(ctx.code, 'conn.cancel', data.member_code, '');
  return { ok: true };
}

function apiBlockAdd_(ctx, data) {
  const other = String(data.member_code || '');
  if (!other || other === ctx.code) throw apiError_('VALIDATION', 'Không hợp lệ');
  if (!isBlocked_(ctx.code, other)) insert_('Blocks', { blocker_code: ctx.code, blocked_code: other });
  const c = activeConnection_(ctx.code, other);
  if (c) update_('Connections', c, { status: 'cancelled', cancelled_by: ctx.code, cancelled_at: nowIso_() });
  const inv = pendingBetween_(ctx.code, other);
  if (inv) update_('Invitations', inv, { status: 'expired', responded_at: nowIso_() });
  return { ok: true };
}

function apiReportCreate_(ctx, data) {
  if (!data.member_code || !data.reason) throw apiError_('VALIDATION', 'Chọn lý do báo cáo');
  insert_('Reports', { report_id: newId_('R'), reporter_code: ctx.code, target_code: String(data.member_code),
    reason: String(data.reason).slice(0, 100), detail: String(data.detail || '').slice(0, 1000), status: 'open' });
  return { ok: true };
}

/**
 * Xóa tài khoản theo yêu cầu: xóa ảnh, hồ sơ, tiêu chí, kênh thông báo; giữ mã hồ sơ và lịch sử
 * kết nối dạng ẩn danh để không ảnh hưởng lượt của người khác. Thực hiện ngay (Luật BVDLCN: tối đa 20–30 ngày).
 */
function apiAccountDelete_(ctx, data) {
  if (data.confirm !== 'XOA') throw apiError_('VALIDATION', 'Nhập XOA để xác nhận');
  purgeMember_(ctx.code, ctx.code);
  return { ok: true };
}

function purgeMember_(code, actor) {
  const m = memberByCode_(code) || {};
  photosOf_(code).forEach(p => { trashFile_(p.original_file_id); trashFile_(p.blur_file_id); trashFile_(p.blur_light_file_id); });
  deleteRows_('Photos', r => String(r.member_code) === String(code));
  deleteRows_('Profiles', r => String(r.member_code) === String(code));
  deleteRows_('Criteria', r => String(r.member_code) === String(code));
  deleteRows_('NotifyChannels', r => String(r.member_code) === String(code));
  deleteRows_('Suggestions', r => String(r.member_code) === String(code));
  deleteRows_('Sessions', r => String(r.member_code) === String(code) || (m.zalo_id && String(r.zalo_id) === String(m.zalo_id)));
  filter_('Connections', c => c.status === 'active' && (String(c.code_a) === String(code) || String(c.code_b) === String(code)))
    .forEach(c => update_('Connections', c, { status: 'cancelled', cancelled_by: code, cancelled_at: nowIso_() }));
  filter_('Invitations', i => i.status === 'pending' && (String(i.from_code) === String(code) || String(i.to_code) === String(code)))
    .forEach(i => update_('Invitations', i, { status: 'expired', message: '' }));
  if (m.member_code) update_('Members', m, { zalo_id: '', full_name: '', phone: '', status: 'deleted', deleted_at: nowIso_() });
  log_(actor, 'account.purge', code, '');
}

/**
 * Webhook Mini App (qua Worker, đã kiểm chữ ký Zalo): người dùng rút lại sự đồng ý và yêu cầu xóa dữ liệu.
 * Xóa hồ sơ hội viên (như tự xóa tài khoản) và mọi đăng ký khách gắn với Zalo ID đó.
 */
function handleMiniappWebhook_(req) {
  if (!req.key || req.key !== secret_('BOT_FORWARD_KEY')) return { ok: false, error: 'forbidden' };
  const ev = req.event || {};
  if (ev.event !== 'user.revoke.consent' || !ev.userId) return { ok: true, ignored: ev.event || '' };
  const zid = String(ev.userId);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('busy'); // Worker thử lại một lần
  try {
    const m = memberByZalo_(zid);
    if (m) purgeMember_(m.member_code, 'zalo:revoke');
    const leads = filter_('Leads', l => String(l.zalo_id) === zid);
    leads.forEach(l => trashFile_(l.photo_file_id));
    deleteRows_('Leads', l => String(l.zalo_id) === zid);
    deleteRows_('Consents', c => String(c.member_code) === 'lead:' + zid);
    deleteRows_('Sessions', r => String(r.zalo_id) === zid);
    log_('zalo', 'revoke_consent', m ? m.member_code : '', 'leads=' + leads.length);
    SpreadsheetApp.flush(); sharedTouchAll_();
    return { ok: true, member: !!m, leads: leads.length };
  } finally { lock.releaseLock(); }
}
