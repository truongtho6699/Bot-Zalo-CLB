/**
 * Hàng chờ ghi: khi nhiều người cùng bấm (ví dụ ngay sau tin "Sự kiện mới"), lệnh đăng ký sự kiện / hủy / đăng ký khách
 * không chờ khóa chung quá 6 giây mà ghi vào tab WriteQueue (trong khóa thêm dòng riêng, rất nhanh) rồi trả về ngay {queued:true}.
 * Một trigger một lần (sau ~30 giây) chạy jobDrainQueue: xử lý lần lượt trong khóa, lỗi thì báo người dùng qua bot.
 * Chỉ tạo trigger khi có hàng chờ, nên không tốn hạn mức chạy nền lúc vắng.
 */
const QUEUE_SHEET = 'WriteQueue';
const QUEUE_MAX_DATA = 20000; // ký tự; lệnh kèm ảnh không xếp hàng
const QUEUE_LABEL = { 'lead.create': 'Đăng ký tham gia CLB', 'event.register': 'Đăng ký sự kiện', 'event.cancel': 'Hủy đăng ký sự kiện' };

function ensureQueueSheet_() {
  const ss = ss_();
  if (ss.getSheetByName(QUEUE_SHEET)) return;
  try { ss.insertSheet(QUEUE_SHEET).getRange(1, 1, 1, SHEETS[QUEUE_SHEET].length).setValues([SHEETS[QUEUE_SHEET]]); }
  catch (e) { /* lượt khác vừa tạo */ }
}

function enqueueWrite_(action, ctx, data) {
  const q = withAppendLock_(20000, () => {
    ensureQueueSheet_();
    return insert_(QUEUE_SHEET, { q_id: newId_('Q'), action: action, zalo_id: ctx.zaloId, data: JSON.stringify(data || {}), status: 'queued' });
  });
  scheduleDrain_(30);
  return { queued: true, q_id: q.q_id, message: 'Đã ghi nhận. Máy chủ đang đông, CLB sẽ xử lý trong vài phút.' };
}

function scheduleDrain_(seconds) {
  const cache = CacheService.getScriptCache();
  if (cache.get('q_sched')) return;
  cache.put('q_sched', '1', seconds + 120);
  try { ScriptApp.newTrigger('jobDrainQueue').timeBased().after(seconds * 1000).create(); }
  catch (e) { cache.remove('q_sched'); console.error('scheduleDrain_', e); }
}

/** Trigger một lần: xử lý hàng chờ trong khóa, tối đa ~4 phút mỗi lượt. */
function jobDrainQueue() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'jobDrainQueue').forEach(t => ScriptApp.deleteTrigger(t));
  const cache = CacheService.getScriptCache();
  cache.remove('q_sched');
  if (!ss_().getSheetByName(QUEUE_SHEET)) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) { scheduleDrain_(30); return; }
  const t0 = Date.now();
  let left = 0;
  try {
    const items = filter_(QUEUE_SHEET, r => r.status === 'queued').sort((a, b) => String(a.created_at).localeCompare(b.created_at));
    for (let i = 0; i < items.length; i++) {
      if (Date.now() - t0 > 240000) { left = items.length - i; break; }
      const q = items[i];
      const route = ROUTES[q.action];
      let ctx = null;
      try {
        if (!route) throw apiError_('VALIDATION', 'Lệnh không hợp lệ');
        const member = memberByZalo_(String(q.zalo_id));
        ctx = checkAuth_(route, { zaloId: String(q.zalo_id), member: member, role: roleOf_(member, String(q.zalo_id)),
          code: member ? String(member.member_code) : '', elevated: false });
        route.fn(ctx, parseJson_(q.data, {}));
        update_(QUEUE_SHEET, q, { status: 'done', done_at: nowIso_() });
      } catch (e) {
        update_(QUEUE_SHEET, q, { status: 'failed', error: String(e.message || e).slice(0, 300), done_at: nowIso_() });
        if (ctx && ctx.code) {
          const ev = q.action.indexOf('event.') === 0 ? byKey_('Events', 'event_id', parseJson_(q.data, {}).event_id) : null;
          queueNotify_(ctx.code, 'queue_failed', { what: QUEUE_LABEL[q.action] + (ev ? ' "' + ev.title + '"' : ''), reason: e.apiCode ? e.message : 'lỗi hệ thống' });
        }
        if (!e.apiCode) console.error('jobDrainQueue', q.q_id, e && e.stack);
      }
    }
    // dọn lệnh đã xong quá 1 ngày (trong khóa thêm dòng để không lệch dòng với lượt đang thêm)
    try { withAppendLock_(10000, () => deleteRows_(QUEUE_SHEET, r => r.status === 'done' && r.done_at && Date.now() - new Date(String(r.done_at)).getTime() > 86400000)); }
    catch (e) { /* để lần sau */ }
  } finally { SpreadsheetApp.flush(); sharedTouchAll_(); lock.releaseLock(); }
  if (left) scheduleDrain_(10);
}
