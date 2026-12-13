/**
 * Hàng chờ ghi: khi nhiều người cùng bấm (ví dụ ngay sau tin "Sự kiện mới"), lệnh đăng ký sự kiện / hủy / đăng ký khách
 * không chờ khóa chung quá 6 giây mà được cất vào hàng chờ rồi trả về ngay {queued:true}.
 * Hàng chờ nằm trong Script Properties (mỗi lệnh một khóa Q_…): ghi mất vài chục mili giây, không mất khi bộ đệm bị xóa.
 * (Thử tải 13/12: ghi hàng chờ bằng appendRow vào Sheet chỉ được ~1 lệnh/giây và mất dòng nếu không khóa.)
 * Một trigger một lần chạy jobDrainQueue: xử lý lần lượt trong khóa chung, ghi kết quả vào tab WriteQueue, lỗi thì báo người dùng qua bot.
 * Chỉ tạo trigger khi có hàng chờ, nên không tốn hạn mức chạy nền lúc vắng.
 */
const QUEUE_SHEET = 'WriteQueue';
const QUEUE_MAX_DATA = 8000; // ký tự; mỗi giá trị Script Properties tối đa 9 KB, lệnh kèm ảnh không xếp hàng
const QUEUE_LABEL = { 'lead.create': 'Đăng ký tham gia CLB', 'event.register': 'Đăng ký sự kiện', 'event.cancel': 'Hủy đăng ký sự kiện' };

/** Khóa người dùng (web app chạy bằng một tài khoản nên có tác dụng như khóa chung thứ hai, tách khỏi khóa ghi chính). */
function withQueueLock_(ms, fn) {
  const lock = LockService.getUserLock();
  if (!lock.tryLock(ms)) throw apiError_('SERVER_BUSY', 'Hệ thống đang bận, vui lòng thử lại');
  try { return fn(); } finally { lock.releaseLock(); }
}

function enqueueWrite_(action, ctx, data) {
  const item = { q_id: newId_('Q'), action: action, zalo_id: ctx.zaloId, data: JSON.stringify(data || {}), created_at: nowIso_() };
  const key = 'Q_' + Date.now() + '_' + item.q_id;
  withQueueLock_(20000, () => PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(item)));
  scheduleDrain_(30);
  return { queued: true, q_id: item.q_id, message: 'Đã ghi nhận. Máy chủ đang đông, CLB sẽ xử lý trong vài phút.' };
}

function scheduleDrain_(seconds) {
  const cache = CacheService.getScriptCache();
  if (cache.get('q_sched')) return;
  cache.put('q_sched', '1', seconds + 120);
  try { ScriptApp.newTrigger('jobDrainQueue').timeBased().after(seconds * 1000).create(); }
  catch (e) { cache.remove('q_sched'); console.error('scheduleDrain_', e); }
}

function queueKeys_() {
  return Object.keys(PropertiesService.getScriptProperties().getProperties()).filter(k => k.indexOf('Q_') === 0).sort();
}

/** Trigger một lần: xử lý hàng chờ trong khóa chung, tối đa ~4 phút mỗi lượt. Job định kỳ cũng gọi để dọn nếu trigger trễ. */
function jobDrainQueue() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'jobDrainQueue').forEach(t => ScriptApp.deleteTrigger(t));
  CacheService.getScriptCache().remove('q_sched');
  drainQueue_();
}

function drainQueue_() {
  const props = PropertiesService.getScriptProperties();
  if (!queueKeys_().length) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) { scheduleDrain_(30); return; }
  const t0 = Date.now();
  let left = 0;
  try {
    ensureQueueSheet_();
    const keys = queueKeys_();
    for (let i = 0; i < keys.length; i++) {
      if (Date.now() - t0 > 240000) { left = keys.length - i; break; }
      const q = parseJson_(props.getProperty(keys[i]), null);
      if (!q) continue;
      const route = ROUTES[q.action];
      let ctx = null, status = 'done', error = '';
      try {
        if (!route) throw apiError_('VALIDATION', 'Lệnh không hợp lệ');
        const member = memberByZalo_(String(q.zalo_id));
        ctx = checkAuth_(route, { zaloId: String(q.zalo_id), member: member, role: roleOf_(member, String(q.zalo_id)),
          code: member ? String(member.member_code) : '', elevated: false });
        route.fn(ctx, parseJson_(q.data, {}));
      } catch (e) {
        status = 'failed'; error = String(e.message || e).slice(0, 300);
        if (ctx && ctx.code) {
          const ev = q.action.indexOf('event.') === 0 ? byKey_('Events', 'event_id', parseJson_(q.data, {}).event_id) : null;
          queueNotify_(ctx.code, 'queue_failed', { what: QUEUE_LABEL[q.action] + (ev ? ' "' + ev.title + '"' : ''), reason: e.apiCode ? e.message : 'lỗi hệ thống' });
        }
        if (!e.apiCode) console.error('drainQueue_', q.q_id, e && e.stack);
      }
      insert_(QUEUE_SHEET, { q_id: q.q_id, action: q.action, zalo_id: q.zalo_id, data: q.data, status: status, error: error, created_at: q.created_at, done_at: nowIso_() });
      try { withQueueLock_(10000, () => props.deleteProperty(keys[i])); }
      catch (e) { left = keys.length - i; break; } // lệnh đã chạy nhưng chưa xóa được: dừng, tránh chạy lại sau
    }
  } finally { SpreadsheetApp.flush(); sharedTouchAll_(); lock.releaseLock(); }
  if (left) scheduleDrain_(10);
}

function ensureQueueSheet_() {
  const ss = ss_();
  if (ss.getSheetByName(QUEUE_SHEET)) return;
  ss.insertSheet(QUEUE_SHEET).getRange(1, 1, 1, SHEETS[QUEUE_SHEET].length).setValues([SHEETS[QUEUE_SHEET]]);
}
