/**
 * Thông báo qua Zalo Bot (bot.zaloplatforms.com).
 * Bot chỉ nhắn được người đã nhắn cho bot, nên hội viên "Bật thông báo" một lần:
 * app lấy mã liên kết → hội viên gửi mã cho bot → webhook ghép chat_id với mã hồ sơ.
 * Webhook của bot đi qua Cloudflare Worker (thư mục worker/) để kiểm tra secret, rồi chuyển về doPost
 * với action "bot.webhook" và khóa BOT_FORWARD_KEY.
 */

const BOT_API = 'https://bot-api.zaloplatforms.com/bot';

const NOTIFY_TEXT = {
  invite_new: p => 'Bạn có 1 lời mời làm quen mới từ hồ sơ #' + p.from + '. Lời mời hết hạn sau ' + cfg_('invite_ttl_days') + ' ngày.',
  invite_accepted: p => 'Hồ sơ #' + p.by + ' đã đồng ý kết nối. Mở app để xem hồ sơ.',
  connected: p => 'Bạn đã kết nối với hồ sơ #' + p.with + '. Mở app để xem hồ sơ và liên hệ qua Zalo.',
  invite_expiring: p => 'Lời mời từ hồ sơ #' + p.from + ' sẽ hết hạn sau 24 giờ. Mở app để trả lời.',
  profile_unavailable: p => 'Hồ sơ #' + p.code + ' không còn nhận kết nối. Lời mời giữa hai bạn đã đóng.',
  review_approved: () => 'Hồ sơ của bạn đã được duyệt. Mở app để xem gợi ý làm quen.',
  review_rejected: p => 'Hồ sơ của bạn cần chỉnh sửa: ' + (p.reason || 'xem chi tiết trong app') + '.',
  membership_expiring: p => 'Gói hội viên của bạn hết hạn sau ' + p.days + ' ngày (' + String(p.expires_at).slice(0, 10) + '). Liên hệ CLB để gia hạn.' +
    (p.used >= p.max ? ' Lưu ý: bạn đã dùng hết ' + p.used + '/' + p.max + ' lượt kết nối, gia hạn không cộng thêm lượt.' : ''),
  event_new: p => 'Sự kiện mới: ' + p.title + ' lúc ' + p.when + ' tại ' + p.location + '. Mở app để đăng ký.',
  event_reminder: p => 'Nhắc lịch: ' + p.title + ' lúc ' + p.when + ' tại ' + p.location + '.',
  event_cancelled: p => 'Sự kiện ' + p.title + ' đã hủy. Xin lỗi vì sự bất tiện.',
  queue_failed: p => p.what + ' chưa thực hiện được: ' + p.reason + '. Mở app để xem và thử lại.',
  linked: p => 'Đã bật thông báo cho hồ sơ #' + p.code + '. Nhắn TẮT để dừng, BẬT để bật lại.',
};

function botToken_() { return secret_('ZALO_BOT_TOKEN'); }

function sendBotMessage_(chatId, text) {
  const token = botToken_();
  if (!token) throw new Error('Chưa đặt ZALO_BOT_TOKEN');
  const res = UrlFetchApp.fetch(BOT_API + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chatId, text: String(text).slice(0, 2000) }),
  });
  const body = parseJson_(res.getContentText(), {});
  if (res.getResponseCode() !== 200 || body.ok === false) throw new Error('Bot ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
  return body;
}

function channelOf_(code) { return byKey_('NotifyChannels', 'member_code', code); }

/** Loại tin gửi ngay trong lúc xử lý thao tác (hội viên chờ phản hồi). Loại khác vào hàng đợi cho job. */
const NOTIFY_IMMEDIATE = ['queue_failed', 'invite_new', 'invite_accepted', 'connected', 'review_approved', 'review_rejected', 'profile_unavailable'];

/**
 * Ghi tin thông báo. Không có kênh bot đang bật thì ghi skipped (chấm đỏ trong app vẫn hiện).
 * Tin quan trọng gửi ngay; gửi lỗi thì để queued cho job gửi lại.
 */
function queueNotify_(code, type, payload) {
  const ch = channelOf_(code);
  const ok = ch && ch.status === 'active' && ch.chat_id;
  const rec = { notif_id: newId_('N'), member_code: String(code), type: type, payload: JSON.stringify(payload || {}),
    channel: 'bot', status: ok ? 'queued' : 'skipped', attempts: 0 };
  if (ok && NOTIFY_IMMEDIATE.indexOf(type) >= 0) {
    try {
      sendBotMessage_(ch.chat_id, notifyText_(type, payload || {}));
      rec.status = 'sent'; rec.sent_at = nowIso_(); rec.attempts = 1;
    } catch (e) {
      rec.attempts = 1; rec.error = String(e.message).slice(0, 300);
    }
  }
  insert_('Notifications', rec);
}

function notifyText_(type, payload) {
  const appUrl = cfg_('mini_app_url');
  const fn = NOTIFY_TEXT[type];
  return (fn ? fn(payload) : type) + (appUrl ? '\n' + appUrl : '');
}

/** Mã liên kết còn hạn của hội viên (để app hiện ngay, không phải chờ tạo mã). */
function pendingLinkCode_(ch) {
  return ch && ch.status !== 'active' && ch.link_code && !isPast_(ch.code_expires_at) ? String(ch.link_code) : '';
}

/** Cấp (hoặc dùng lại) mã liên kết bot cho hội viên. Mã có hạn 7 ngày; dùng xong thì bỏ. */
function issueLinkCode_(memberCode, zaloId) {
  let ch = channelOf_(memberCode);
  const reuse = pendingLinkCode_(ch);
  if (reuse) return { code: reuse, ch: ch };
  const code = 'KN-' + memberCode + '-' + randomCode_(4);
  const patch = { link_code: code, code_expires_at: addDaysIso_(7), zalo_id: zaloId };
  if (ch) update_('NotifyChannels', ch, Object.assign(patch, ch.status === 'active' ? {} : { status: 'pending' }));
  else ch = insert_('NotifyChannels', Object.assign({ member_code: memberCode, status: 'pending' }, patch));
  return { code: code, ch: ch };
}

function apiNotifyLinkCode_(ctx) {
  const r = issueLinkCode_(ctx.code, ctx.zaloId);
  return { link_code: r.code, expires_in_minutes: 7 * 1440, bot_chat_url: cfg_('bot_chat_url'), status: r.ch.status };
}

function apiNotifyStatus_(ctx) {
  const ch = channelOf_(ctx.code);
  return { status: ch ? ch.status : 'none', linked_at: ch ? ch.linked_at : '', link_code: pendingLinkCode_(ch), bot_chat_url: cfg_('bot_chat_url') };
}

function apiNotifyDisable_(ctx) {
  const ch = channelOf_(ctx.code);
  if (ch) update_('NotifyChannels', ch, { status: 'disabled' });
  return { status: 'disabled' };
}

/** Nhận update từ Worker. update theo định dạng webhook của Zalo Bot Platform. */
function handleBotWebhook_(req) {
  if (!req.key || req.key !== secret_('BOT_FORWARD_KEY')) return { ok: false, error: 'forbidden' };
  const u = req.update || {};
  const msg = (u.result && u.result.message) || u.message || {};
  const chatId = String((msg.chat && msg.chat.id) || (msg.from && msg.from.id) || '');
  const text = String(msg.text || '').trim();
  if (!chatId) return { ok: true };
  // Chỉ nhận liên kết trong chat riêng: thông báo là tin cá nhân, không được hiện trong nhóm.
  const chatType = String((msg.chat && (msg.chat.chat_type || msg.chat.type)) || '').toUpperCase();
  if (chatType && chatType !== 'PRIVATE') {
    if (/KN-\d+-[A-Z0-9]{4}/i.test(text)) safeReply_(chatId, 'Vì lý do riêng tư, mã liên kết chỉ dùng trong chat riêng với bot. Bạn hãy xóa tin chứa mã ở nhóm này, rồi mở Mini App → Tôi → Thông báo qua Zalo để lấy mã mới và nhắn riêng cho bot.');
    return { ok: true };
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    const m = text.toUpperCase().match(/KN-(\d+)-([A-Z0-9]{4})/);
    if (m) {
      const ch = find_('NotifyChannels', r => String(r.link_code).toUpperCase() === m[0]);
      if (!ch || isPast_(ch.code_expires_at)) { safeReply_(chatId, 'Mã đã hết hạn hoặc không đúng. Mở app, bấm Bật thông báo để lấy mã mới.'); return { ok: true }; }
      // một chat_id chỉ gắn một hồ sơ
      filter_('NotifyChannels', r => String(r.chat_id) === chatId && r.member_code !== ch.member_code).forEach(r => update_('NotifyChannels', r, { chat_id: '', status: 'disabled' }));
      update_('NotifyChannels', ch, { chat_id: chatId, status: 'active', linked_at: nowIso_(), link_code: '', last_error: '' });
      safeReply_(chatId, NOTIFY_TEXT.linked({ code: ch.member_code }));
      return { ok: true };
    }
    const ch = find_('NotifyChannels', r => String(r.chat_id) === chatId);
    const t = stripVn_(text).toUpperCase();
    if (ch && (t === 'TAT' || t === 'STOP')) { update_('NotifyChannels', ch, { status: 'disabled' }); safeReply_(chatId, 'Đã tắt thông báo. Nhắn BẬT để bật lại.'); }
    else if (ch && (t === 'BAT' || t === 'START')) { update_('NotifyChannels', ch, { status: 'active' }); safeReply_(chatId, 'Đã bật lại thông báo.'); }
    else safeReply_(chatId, 'Đây là kênh thông báo của ' + cfg_('club_name') + '. Để bật thông báo, mở Mini App → Tôi → Bật thông báo và gửi mã liên kết vào đây.');
  } finally { SpreadsheetApp.flush(); sharedTouchAll_(); lock.releaseLock(); }
  return { ok: true };
}

function safeReply_(chatId, text) { try { sendBotMessage_(chatId, text); } catch (e) { console.error(e); } }

/** Job 15 phút: gửi tối đa 100 tin đang chờ, lỗi thử lại tối đa 3 lần. */
function jobSendNotifications() {
  try { drainQueue_(); } catch (e) { console.error('drainQueue_ từ job thông báo', e); } // phòng khi trigger hàng chờ trễ
  const pending = filter_('Notifications', n => n.status === 'queued').slice(0, 100);
  pending.forEach(n => {
    const ch = channelOf_(n.member_code);
    if (!ch || ch.status !== 'active' || !ch.chat_id) { update_('Notifications', n, { status: 'skipped' }); return; }
    const text = notifyText_(n.type, parseJson_(n.payload, {}));
    try {
      sendBotMessage_(ch.chat_id, text);
      update_('Notifications', n, { status: 'sent', sent_at: nowIso_(), attempts: Number(n.attempts || 0) + 1 });
    } catch (e) {
      const tries = Number(n.attempts || 0) + 1;
      update_('Notifications', n, { status: tries >= 3 ? 'failed' : 'queued', attempts: tries, error: String(e.message).slice(0, 300) });
      update_('NotifyChannels', ch, { last_error: String(e.message).slice(0, 200) });
    }
  });
}
