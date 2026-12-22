/** Lượt, lời mời, lọc lời nhắn. */

function maxConnectionsFor_(member) {
  const g = member.gender || ((profileOf_(member.member_code) || {}).gender);
  const base = g === 'female' ? cfgNum_('max_connections_lifetime_female') : cfgNum_('max_connections_lifetime_male');
  return base + (Number(member.bonus_connections) || 0);
}

/** Lượt của một hội viên: kết nối đã dùng (tính cả kết nối đã hủy), lời mời trong ngày. */
function quotaOf_(member) {
  const code = String(member.member_code);
  const today = todayVn_();
  const used = filter_('Connections', c => String(c.code_a) === code || String(c.code_b) === code).length;
  const max = maxConnectionsFor_(member);
  let sent = 0, received = 0;
  rows_('Invitations').forEach(i => {
    if (String(i.created_at).slice(0, 10) !== today) return;
    if (String(i.from_code) === code) sent++;
    if (String(i.to_code) === code) received++;
  });
  const g = member.gender || ((profileOf_(code) || {}).gender);
  const warnAt = g === 'female' ? cfgNum_('near_quota_warning_female') : cfgNum_('near_quota_warning_male');
  return {
    connections_used: used, connections_max: max, connections_left: Math.max(0, max - used),
    near_limit: used >= warnAt && used < max,
    invites_per_day: cfgNum_('invites_per_day'), sent_today: sent, invites_left: Math.max(0, cfgNum_('invites_per_day') - sent),
    received_today: received,
  };
}

/** Lọc lời nhắn: SĐT, link, @tài khoản, tên mạng xã hội, từ cấm. Trả lý do hoặc ''. */
function messageViolation_(text) {
  if (!text) return '';
  const numWords = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
  let s = stripVn_(text);
  const asDigits = s.replace(/[a-z]+/g, w => (numWords[w] !== undefined ? String(numWords[w]) : ' ' + w + ' ')).replace(/[^0-9a-z@.]/g, '');
  if (/\d{8,}/.test(asDigits) || /\d{8,}/.test(s.replace(/\D/g, ''))) return 'số điện thoại';
  if (/(https?:|www\.|\.com|\.vn|\.net|\.me\b|bit\.ly|t\.me)/.test(s.replace(/\s/g, ''))) return 'đường link';
  if (/@\w{3,}/.test(s)) return 'tài khoản mạng xã hội';
  if (/(zalo|facebook|\bfb\b|tiktok|instagram|\binsta\b|telegram|messenger|viber)/.test(s)) return 'tên mạng xã hội';
  const banned = cfg_('banned_words').split(',').map(w => stripVn_(w).trim()).filter(Boolean);
  if (banned.some(w => s.indexOf(w) >= 0)) return 'từ ngữ không phù hợp';
  return '';
}

function isBlocked_(a, b) {
  return !!find_('Blocks', r => (String(r.blocker_code) === String(a) && String(r.blocked_code) === String(b)) ||
    (String(r.blocker_code) === String(b) && String(r.blocked_code) === String(a)));
}
function pendingBetween_(a, b) {
  return find_('Invitations', i => i.status === 'pending' &&
    ((String(i.from_code) === String(a) && String(i.to_code) === String(b)) || (String(i.from_code) === String(b) && String(i.to_code) === String(a))));
}
function anyConnection_(a, b) {
  return find_('Connections', c => (String(c.code_a) === String(a) && String(c.code_b) === String(b)) || (String(c.code_a) === String(b) && String(c.code_b) === String(a)));
}
function activeConnection_(a, b) { const c = anyConnection_(a, b); return c && c.status === 'active' ? c : null; }

const LIMIT_MSG = 'Bạn đã hết lượt kết nối, vui lòng liên hệ Admin để được hỗ trợ';

function apiInviteSend_(ctx, data) {
  const to = String(data.to || '');
  const me = profileOf_(ctx.code);
  if (!me || me.review_status !== 'approved') throw apiError_('PROFILE_NOT_APPROVED', 'Hồ sơ của bạn chưa được duyệt');
  if (!to || to === ctx.code) throw apiError_('VALIDATION', 'Người nhận không hợp lệ');
  const target = memberByCode_(to), tp = profileOf_(to);
  if (!target || !tp || tp.review_status !== 'approved' || !isActiveMember_(target)) throw apiError_('VALIDATION', 'Hồ sơ này hiện không nhận lời mời');
  if (!sameSide_(ctx.code, to)) throw apiError_('VALIDATION', 'Hồ sơ này hiện không nhận lời mời');

  const myQ = quotaOf_(ctx.member), theirQ = quotaOf_(target);
  if (myQ.connections_left <= 0) throw apiError_('CONNECTION_LIMIT', LIMIT_MSG);
  if (theirQ.connections_left <= 0) throw apiError_('CONNECTION_LIMIT', 'Hồ sơ này không còn nhận kết nối');
  if (isBlocked_(ctx.code, to)) throw apiError_('BLOCKED', 'Không thể gửi lời mời tới hồ sơ này');
  if (anyConnection_(ctx.code, to)) throw apiError_('ALREADY_INVITED', 'Hai bạn đã từng kết nối');

  const reverse = find_('Invitations', i => i.status === 'pending' && String(i.from_code) === to && String(i.to_code) === ctx.code);
  if (reverse) return acceptInvitation_(reverse, ctx); // hai bên cùng mời → kết nối luôn
  if (pendingBetween_(ctx.code, to)) throw apiError_('ALREADY_INVITED', 'Bạn đã gửi lời mời tới hồ sơ này');

  const cooldown = cfgNum_('decline_cooldown_days') * 864e5;
  const declined = find_('Invitations', i => i.status === 'declined' && String(i.from_code) === ctx.code && String(i.to_code) === to &&
    Date.now() - parseIso_(i.responded_at).getTime() < cooldown);
  if (declined) throw apiError_('COOLDOWN', 'Bạn chưa thể mời lại hồ sơ này');

  const message = String(data.message || '').trim().slice(0, 150);
  const bad = messageViolation_(message);
  if (bad) throw apiError_('MESSAGE_REJECTED', 'Lời nhắn không được chứa ' + bad + '. Vui lòng sửa lại.');

  if (myQ.invites_left <= 0) throw apiError_('DAILY_LIMIT', 'Bạn đã dùng hết ' + myQ.invites_per_day + ' lời mời hôm nay');
  if (theirQ.received_today >= cfgNum_('invites_received_per_day')) throw apiError_('RECEIVER_DAILY_LIMIT', 'Hồ sơ này đã nhận đủ lời mời hôm nay, hãy thử lại vào ngày mai');

  const inv = insert_('Invitations', {
    inv_id: newId_('I'), from_code: ctx.code, to_code: to, message: message, status: 'pending',
    expires_at: addDaysIso_(cfgNum_('invite_ttl_days')),
  });
  // Hồ sơ mẫu (khu kiểm duyệt) tự đồng ý ngay để người kiểm duyệt thử được bước kết nối
  if (isDemoMember_(target)) return acceptInvitation_(inv, { code: to, member: target });
  queueNotify_(to, 'invite_new', { from: ctx.code });
  return { inv_id: inv.inv_id, remaining_today: myQ.invites_left - 1 };
}

function apiInviteList_(ctx) {
  const profiles = {};
  rows_('Profiles').forEach(p => { profiles[String(p.member_code)] = p; });
  const me = profiles[ctx.code];
  const out = { received: [], sent: [] };
  rows_('Invitations').forEach(i => {
    const isTo = String(i.to_code) === ctx.code, isFrom = String(i.from_code) === ctx.code;
    if (!isTo && !isFrom) return;
    if (i.status !== 'pending' && Date.now() - parseIso_(i.created_at).getTime() > 30 * 864e5) return;
    const other = isTo ? String(i.from_code) : String(i.to_code);
    const p = profiles[other];
    if (!p) return;
    const item = { inv_id: i.inv_id, status: i.status, message: isTo ? i.message : i.message, created_at: i.created_at,
      expires_at: i.expires_at, card: cardOf_(p, undefined, me) };
    (isTo ? out.received : out.sent).push(item);
  });
  out.received.sort((a, b) => String(b.created_at).localeCompare(a.created_at));
  out.sent.sort((a, b) => String(b.created_at).localeCompare(a.created_at));
  out.quota = quotaOf_(ctx.member);
  return out;
}

function apiInviteRespond_(ctx, data) {
  const inv = byKey_('Invitations', 'inv_id', data.inv_id);
  if (!inv || String(inv.to_code) !== ctx.code) throw apiError_('VALIDATION', 'Không tìm thấy lời mời');
  if (inv.status !== 'pending') throw apiError_('VALIDATION', 'Lời mời đã được xử lý');
  if (isPast_(inv.expires_at)) { update_('Invitations', inv, { status: 'expired' }); throw apiError_('VALIDATION', 'Lời mời đã hết hạn'); }
  if (data.accept) return acceptInvitation_(inv, ctx);
  update_('Invitations', inv, { status: 'declined', responded_at: nowIso_() });
  return { status: 'declined' };
}

/** Đồng ý: kiểm tra lượt hai bên trong cùng một khóa, tạo kết nối, khóa lượt khi đạt tối đa. */
function acceptInvitation_(inv, ctx) {
  const sender = memberByCode_(inv.from_code), receiver = memberByCode_(inv.to_code);
  if (!isActiveMember_(sender)) throw apiError_('VALIDATION', 'Người gửi đã hết hạn hội viên');
  if (quotaOf_(receiver).connections_left <= 0) throw apiError_('CONNECTION_LIMIT', LIMIT_MSG);
  if (quotaOf_(sender).connections_left <= 0) {
    update_('Invitations', inv, { status: 'expired', responded_at: nowIso_() });
    throw apiError_('CONNECTION_LIMIT', 'Người gửi đã hết lượt kết nối');
  }
  update_('Invitations', inv, { status: 'accepted', responded_at: nowIso_() });
  const conn = insert_('Connections', { conn_id: newId_('C'), code_a: inv.from_code, code_b: inv.to_code, inv_id: inv.inv_id, status: 'active' });
  queueNotify_(String(inv.from_code), 'invite_accepted', { by: String(inv.to_code) });
  queueNotify_(String(inv.to_code), 'connected', { with: String(inv.from_code) });
  [sender, receiver].forEach(m => { if (quotaOf_(m).connections_left <= 0) closePendingFor_(String(m.member_code)); });
  return { status: 'accepted', conn_id: conn.conn_id, other: ctx.code === String(inv.to_code) ? String(inv.from_code) : String(inv.to_code) };
}

/** Hết lượt: mọi lời mời đang chờ của người này chuyển expired, báo bên kia. */
function closePendingFor_(code) {
  filter_('Invitations', i => i.status === 'pending' && (String(i.from_code) === code || String(i.to_code) === code)).forEach(i => {
    update_('Invitations', i, { status: 'expired', responded_at: nowIso_() });
    const other = String(i.from_code) === code ? String(i.to_code) : String(i.from_code);
    queueNotify_(other, 'profile_unavailable', { code: code });
  });
}
