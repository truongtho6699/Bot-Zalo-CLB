/** Job định kỳ. Cài bằng menu CLB → Cài job định kỳ (installTriggers). */

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try { fn(); } finally { SpreadsheetApp.flush(); sharedTouchAll_(); lock.releaseLock(); }
}

/** Mỗi giờ: lời mời quá hạn → expired; nhắc lời mời còn 24 giờ. */
function jobExpireInvitations() {
  withLock_(() => {
    const in24h = Date.now() + 24 * 36e5;
    filter_('Invitations', i => i.status === 'pending').forEach(i => {
      const exp = parseIso_(i.expires_at).getTime();
      if (exp < Date.now()) { update_('Invitations', i, { status: 'expired' }); return; }
      const key = 'remind_' + i.inv_id;
      if (exp < in24h && !CacheService.getScriptCache().get(key)) {
        queueNotify_(String(i.to_code), 'invite_expiring', { from: String(i.from_code) });
        CacheService.getScriptCache().put(key, '1', 21600);
      }
    });
  });
}

/** 00:30 hằng ngày: nhắc gia hạn trước 7 và 1 ngày; hết hạn thì đóng lời mời đang chờ. */
function jobMemberships() {
  withLock_(() => {
    const today = todayVn_();
    rows_('Members').forEach(m => {
      if (m.role !== ROLE.MEMBER || m.status !== 'active' || !m.expires_at) return;
      const days = Math.round((parseIso_(String(m.expires_at).slice(0, 10)).getTime() - parseIso_(today).getTime()) / 864e5);
      if (days === 7 || days === 1) {
        const q = quotaOf_(m);
        queueNotify_(m.member_code, 'membership_expiring', { days: days, expires_at: m.expires_at, used: q.connections_used, max: q.connections_max });
      }
      if (days === -1) {
        filter_('Invitations', i => i.status === 'pending' && (String(i.from_code) === String(m.member_code) || String(i.to_code) === String(m.member_code)))
          .forEach(i => update_('Invitations', i, { status: 'expired' }));
      }
    });
  });
}

/**
 * 01:00: tính lại gợi ý cho toàn bộ hội viên trong đêm.
 * Tính trong bộ nhớ (không khóa Sheet), mỗi lượt tối đa ~4 phút rồi ghi một lần.
 * Chưa xong thì hẹn lượt tiếp sau 1 phút (jobRecomputeContinue) cho tới hết danh sách.
 */
function jobRecomputeSuggestions(isContinue) {
  const props = PropertiesService.getScriptProperties();
  const started = Date.now();
  if (isContinue !== true) props.setProperty('recompute_offset', '0');
  const pool = eligibleProfiles_();
  const neighbors = neighborsMap_();
  let offset = Number(props.getProperty('recompute_offset') || 0);
  const results = {};
  while (offset < pool.length && Date.now() - started < 4 * 60 * 1000) {
    const code = pool[offset].member_code;
    results[code] = computeSuggestions_(code, pool, neighbors);
    offset++;
  }
  withLock_(() => saveSuggestions_(results));
  if (offset < pool.length) {
    props.setProperty('recompute_offset', String(offset));
    ScriptApp.newTrigger('jobRecomputeContinue').timeBased().after(60 * 1000).create();
  } else {
    props.setProperty('recompute_offset', '0');
    props.setProperty('recompute_done_at', nowIso_());
  }
}

/** Lượt tính tiếp theo trong đêm. Xóa trigger một lần của chính nó rồi chạy tiếp. */
function jobRecomputeContinue() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'jobRecomputeContinue') ScriptApp.deleteTrigger(t); });
  jobRecomputeSuggestions(true);
}

/** Mỗi 10 phút: chỉ xử lý hàng đợi tính lại (hồ sơ vừa duyệt hoặc vừa sửa tiêu chí). */
function jobRecomputeQueue() {
  const queue = parseJson_(CacheService.getScriptCache().get('recompute_queue'), []);
  if (!queue.length) return;
  CacheService.getScriptCache().remove('recompute_queue');
  const pool = eligibleProfiles_(), neighbors = neighborsMap_();
  const results = {};
  queue.forEach(c => { results[c] = computeSuggestions_(c, pool, neighbors); });
  withLock_(() => saveSuggestions_(results));
}

/** 03:00: xóa phiên hết hạn, mã kích hoạt và mã liên kết bot quá hạn, tin đã gửi lâu ngày. */
function jobCleanup() {
  withLock_(() => {
    deleteRows_('Sessions', s => isPast_(s.expires_at));
    deleteRows_('ActivationCodes', a => !a.used_at && isPast_(a.expires_at) && Date.now() - parseIso_(a.expires_at).getTime() > 30 * 864e5);
    filter_('NotifyChannels', c => c.link_code && isPast_(c.code_expires_at)).forEach(c => update_('NotifyChannels', c, { link_code: '' }));
    deleteRows_('Notifications', n => n.status !== 'queued' && Date.now() - parseIso_(n.created_at).getTime() > 60 * 864e5);
  });
  cleanupOrphanPhotos_();
}

/**
 * Ảnh mồ côi: file trong CLB_Photos không còn dòng nào trong tab Photos tham chiếu (ảnh bị thay, hồ sơ đã xóa…).
 * Chỉ bỏ vào thùng rác file tạo trước đó hơn 2 ngày (tránh xóa ảnh đang tải dở). Dừng sau 4 phút, đêm sau chạy tiếp.
 */
function cleanupOrphanPhotos_() {
  const used = {};
  rows_('Photos').forEach(p => { [p.original_file_id, p.blur_file_id, p.blur_light_file_id].forEach(id => { if (id) used[id] = 1; }); });
  rows_('Leads').forEach(l => { if (l.photo_file_id) used[l.photo_file_id] = 1; });
  rows_('Events').forEach(e => parseJson_(e.recap_photo_ids, []).forEach(id => { used[id] = 1; }));
  const started = Date.now(), cutoff = Date.now() - 2 * 864e5;
  let n = 0;
  const sweep = folder => {
    const files = folder.getFiles();
    while (files.hasNext()) {
      if (Date.now() - started > 4 * 60 * 1000) return false;
      const f = files.next();
      if (!used[f.getId()] && f.getDateCreated().getTime() < cutoff) { f.setTrashed(true); n++; }
    }
    const subs = folder.getFolders();
    while (subs.hasNext()) { if (sweep(subs.next()) === false) return false; }
    return true;
  };
  const root = photoRoot_();
  ['Original', 'Blur', 'BlurLight'].forEach(name => { const it = root.getFoldersByName(name); if (it.hasNext()) sweep(it.next()); });
  if (n) log_('job', 'photo.orphans', '', 'Đã bỏ ' + n + ' ảnh mồ côi vào thùng rác');
  return n;
}

/** Chủ nhật 02:00: sao file dữ liệu vào thư mục Backup, giữ 8 bản. */
function jobBackup() {
  let folderId = cfg_('backup_folder_id');
  let folder;
  try { folder = DriveApp.getFolderById(folderId); } catch (e) { folder = DriveApp.createFolder('CLB_Backup'); setCfg_('backup_folder_id', folder.getId()); }
  const file = DriveApp.getFileById(ss_().getId());
  file.makeCopy('CLB_Data_backup_' + todayVn_(), folder);
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(8).forEach(f => f.setTrashed(true));
}

/** 08:00: đóng đăng ký sự kiện quá hạn/hết chỗ, nhắc trước 1 ngày. */
function jobEvents() {
  withLock_(() => {
    const tomorrow = Utilities.formatDate(new Date(Date.now() + 864e5), TZ, 'yyyy-MM-dd');
    rows_('Events').forEach(ev => {
      if (ev.status === 'open') {
        const full = Number(ev.capacity) && regsOf_(ev.event_id).length >= Number(ev.capacity);
        if (full || (ev.register_deadline && isPast_(ev.register_deadline)) || isPast_(ev.start_at)) update_('Events', ev, { status: 'closed' });
      }
      if ((ev.status === 'open' || ev.status === 'closed') && String(ev.start_at).slice(0, 10) === tomorrow) {
        const payload = { title: ev.title, when: whenText_(ev), location: ev.location };
        regsOf_(ev.event_id).forEach(r => queueNotify_(r.member_code, 'event_reminder', payload));
      }
    });
  });
}

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('jobExpireInvitations').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('jobMemberships').timeBased().atHour(0).nearMinute(30).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('jobRecomputeSuggestions').timeBased().atHour(1).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('jobRecomputeQueue').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('jobSendNotifications').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('jobCleanup').timeBased().atHour(3).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('jobBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).inTimezone(TZ).create();
  ScriptApp.newTrigger('jobEvents').timeBased().atHour(8).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('jobBuildStats').timeBased().atHour(4).everyDays(1).inTimezone(TZ).create();
  return 'Đã cài 9 job định kỳ';
}
