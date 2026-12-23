/**
 * Chạy thử toàn bộ Apps Script trên Node với Google Sheets/Drive giả lập trong bộ nhớ.
 * node tests/gas-smoke.test.js
 * Không gọi mạng thật: Zalo Graph và Bot API được giả lập.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');

// ---------- Giả lập dịch vụ Google ----------
function makeSheet(name) {
  const data = []; // mảng 2 chiều, dòng 1 = tiêu đề
  const width = () => data.reduce((m, r) => Math.max(m, r.length), 0);
  const range = (r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => {
      const v = (data[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v;
    })),
    setValues: (vals) => { vals.forEach((row, i) => row.forEach((v, j) => { data[r - 1 + i] = data[r - 1 + i] || []; data[r - 1 + i][c - 1 + j] = v; })); return range(r, c, nr, nc); },
    setValue: (v) => { data[r - 1] = data[r - 1] || []; data[r - 1][c - 1] = v; },
    clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (data[r - 1 + i]) data[r - 1 + i][c - 1 + j] = ''; },
    setFontWeight() { return this; }, setBackground() { return this; }, setNumberFormat() { return this; },
  });
  return {
    _data: data, getName: () => name,
    getLastRow: () => { for (let i = data.length - 1; i >= 0; i--) if ((data[i] || []).some(v => v !== '' && v !== undefined)) return i + 1; return 0; },
    getLastColumn: width, getMaxRows: () => 1000,
    getRange: range,
    appendRow(row) { data[this.getLastRow()] = row.slice(); },
    deleteRow(r) { data.splice(r - 1, 1); },
    clearContents() { data.length = 0; },
    setFrozenRows() {},
  };
}
function makeSpreadsheet(id) {
  const sheets = {};
  return {
    getId: () => id, getSheetByName: n => sheets[n] || null,
    insertSheet: n => (sheets[n] = makeSheet(n)), getSheets: () => Object.values(sheets),
    deleteSheet: s => delete sheets[s.getName()], toast() {}, _sheets: sheets,
  };
}
const files = {};
let fileSeq = 0;
function makeFolder(name) {
  const children = {};
  const f = {
    getId: () => 'folder_' + name, getName: () => name,
    getFoldersByName: n => { let used = false; return { hasNext: () => !used && !!children[n], next: () => { used = true; return children[n]; } }; },
    createFolder: n => (children[n] = makeFolder(n)),
    createFile: blob => { const id = 'file' + (++fileSeq); files[id] = { id, blob, sharing: 'private', trashed: false, created: new Date() }; return { getId: () => id, getUrl: () => 'https://drive.google.com/file/d/' + id, getName: () => blob.name }; },
    getFiles: () => { const list = []; let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; },
    getFolders: () => { const list = Object.values(children); let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; },
  };
  return f;
}
const mainSS = makeSpreadsheet('SS_MAIN');
const rootFolder = makeFolder('root');
const props = {};
const cacheStore = {};
const sentBot = [];
let lockBusy = false;
const triggers = [];
let zaloUsers = {}; // access_token → {id,name}

const sandbox = {
  console,
  SpreadsheetApp: {
    getActiveSpreadsheet: () => mainSS, openById: id => { if (id === 'SS_MAIN') return mainSS; throw new Error('not found'); },
    create: n => makeSpreadsheet('SS_' + n), flush() {}, getUi: () => ({}), getActiveSheet: () => null,
  },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props), getKeys: () => Object.keys(props) }) },
  CacheService: { getScriptCache: () => ({ get: k => cacheStore[k] || null, put: (k, v) => { cacheStore[k] = String(v); }, remove: k => delete cacheStore[k], removeAll: ks => ks.forEach(k => delete cacheStore[k]),
    getAll: ks => { const o = {}; ks.forEach(k => { if (cacheStore[k] !== undefined) o[k] = cacheStore[k]; }); return o; },
    putAll: (o) => { Object.keys(o).forEach(k => { cacheStore[k] = String(o[k]); }); } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => !lockBusy, releaseLock() {} }), getUserLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  Utilities: {
    formatDate(d, tz, fmt) {
      const v = new Date(d.getTime() + 7 * 36e5);
      const p = n => String(n).padStart(2, '0');
      return fmt.replace("'T'", 'T').replace('yyyy', v.getUTCFullYear()).replace('MM', p(v.getUTCMonth() + 1)).replace('dd', p(v.getUTCDate()))
        .replace('HH', p(v.getUTCHours())).replace('mm', p(v.getUTCMinutes())).replace('ss', p(v.getUTCSeconds()));
    },
    getUuid: () => crypto.randomUUID(),
    computeHmacSha256Signature: (s, k) => Array.from(crypto.createHmac('sha256', k).update(s, 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
    computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    base64Decode: s => Array.from(Buffer.from(s, 'base64')),
    base64Encode: b => Buffer.from(b).toString('base64'),
    newBlob: (bytes, type, name) => ({ bytes, type, name, getBytes: () => bytes, setName(n) { this.name = n; return this; } }),
  },
  DriveApp: {
    getRootFolder: () => rootFolder,
    createFolder: n => makeFolder(n), getFolderById: id => { if (id && id.indexOf('folder_') === 0) return makeFolder(id.slice(7)); throw new Error('no folder'); },
    getFileById: id => { const f = files[id]; if (!f) throw new Error('no file'); return {
      setSharing: () => { f.sharing = 'public'; }, setTrashed: t => { f.trashed = t; }, getBlob: () => f.blob, getId: () => id,
      makeCopy: () => ({}),
    }; },
    Access: { ANYONE_WITH_LINK: 'a' }, Permission: { VIEW: 'v' },
  },
  UrlFetchApp: {
    fetch(url, opt) {
      opt = opt || {};
      const resp = (code, body) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(body), getBlob: () => sandbox.Utilities.newBlob([1, 2, 3], 'image/jpeg', 'x') });
      if (url.indexOf('graph.zalo.me/v2.0/me/info') >= 0) return resp(200, { data: { number: '84912345678' } });
      if (url.indexOf('graph.zalo.me/v2.0/me') >= 0) { const u = zaloUsers[opt.headers.access_token]; return u ? resp(200, u) : resp(401, { error: 1 }); }
      if (url.indexOf('bot-api.zaloplatforms.com') >= 0) { sentBot.push(JSON.parse(opt.payload)); return resp(200, { ok: true }); }
      return resp(200, {});
    },
  },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; }, getContent: () => s }), MimeType: { JSON: 'json' } },
  Session: { getActiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
  ScriptApp: {
    getProjectTriggers: () => [{ getHandlerFunction: () => 'jobRecomputeContinue' }], deleteTrigger() {}, WeekDay: { SUNDAY: 'SUN' },
    newTrigger: () => { const b = { timeBased: () => b, everyHours: () => b, everyMinutes: () => b, atHour: () => b, nearMinute: () => b, everyDays: () => b, inTimezone: () => b, onWeekDay: () => b, after: () => b, create: () => { triggers.push('t'); return {}; } }; return b; },
  },
};
vm.createContext(sandbox);
const gasDir = path.join(__dirname, '..', 'gas');
const src = fs.readdirSync(gasDir).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(gasDir, f), 'utf8')).join('\n;\n');
vm.runInContext(src + '\n;this.__g = { doPost, update_, menuUpdateCatalogs, chiOf_, criterionMatch_, pairScore_, wardLabel_, menuSetup, jobRecomputeSuggestions, jobRecomputeQueue, jobSendNotifications, jobExpireInvitations, jobMemberships, jobEvents, jobCleanup, jobBuildStats, jobRecomputeContinue, jobDrainQueue, saveSuggestions_, installTriggers, setStaffPin_, apiAdminMemberCreate_, apiAdminMemberGrant_, setCfg_, rows_, invalidate_, ROLE, seedReviewData, seedReviewerSocial };', sandbox, { filename: 'gas-bundle.js' });
const G = sandbox.__g;
G.toast_ = () => {};

// ---------- Tiện ích gọi API ----------
// Mỗi lượt gọi Apps Script là một lần chạy mới: xóa bộ nhớ trong của lượt trước (chỉ còn CacheService dùng chung)
const resetRun = () => vm.runInContext('for (const k in _tableCache) delete _tableCache[k]; for (const k in _touched) delete _touched[k]; _cfg = null; _sharedRead = false;', sandbox);
function call(action, data, token) {
  resetRun();
  const out = G.doPost({ postData: { contents: JSON.stringify({ action, token, data }) } });
  return JSON.parse(out.getContent());
}
function ok(action, data, token) {
  const r = call(action, data, token);
  if (!r.ok) throw new Error(action + ' → ' + JSON.stringify(r.error));
  return r.data;
}
function err(action, data, token) {
  const r = call(action, data, token);
  assert(!r.ok, action + ' lẽ ra phải lỗi');
  return r.error.code;
}
const IMG = Buffer.from('fake-jpeg').toString('base64');
let passed = 0;
function step(name, fn) { fn(); passed++; console.log('  ✓ ' + name); }

// ---------- Kịch bản ----------
console.log('Smoke test Apps Script');
step('Cài đặt lần đầu tạo đủ tab và danh mục', () => {
  sandbox.ss_ && 0;
  vm.runInContext('ss_().toast = function(){}', sandbox);
  G.menuSetup();
  assert(mainSS.getSheetByName('Members'));
  assert(G.rows_('Catalogs').filter(r => r.catalog === 'province').length === 34);
  assert.strictEqual(G.rows_('Config').find(r => r.key === 'max_connections_lifetime_female').value, '10');
  G.setCfg_('owner_zalo_id', '1000000001');
  G.setCfg_('show_match_score', 'FALSE');
});

zaloUsers = { t_owner: { id: '1000000001', name: 'Chủ CLB' }, t_a: { id: '1000000002', name: 'An' }, t_b: { id: '1000000003', name: 'Bình' }, t_guest: { id: '1000000004', name: 'Khách' } };
const uid = t => ({ user_id: zaloUsers[t] ? zaloUsers[t].id : t });
let owner, a, b, guest, codeA, codeB;
step('Đăng nhập bằng ID Zalo; PIN quản trị tắt mặc định, bật được trong Config', () => {
  owner = ok('auth.login', uid('t_owner')).session_token;
  ok('admin.lead.list', {}, owner); // admin_pin = FALSE: vào thẳng
  G.setCfg_('admin_pin', 'TRUE');
  assert.strictEqual(err('admin.lead.list', {}, owner), 'PIN_REQUIRED');
  assert.strictEqual(err('auth.pin', { pin: '123456' }, owner), 'PIN_NOT_SET');
  G.setStaffPin_('1000000001', '246810');
  assert.strictEqual(err('auth.pin', { pin: '000000' }, owner), 'INVALID_PIN');
  assert(ok('auth.pin', { pin: '246810' }, owner).elevated);
  guest = ok('auth.login', uid('t_guest'));
  assert.strictEqual(guest.account.role, 'guest');
  guest = guest.session_token;
  assert.strictEqual(err('auth.login', { user_id: 'bad' }), 'UNAUTHORIZED');
});
step('Khách để lại thông tin, không xem được gợi ý', () => {
  ok('lead.create', { full_name: 'Khách Một', phone: '0901234567', gender: 'male', consent: true, photo: IMG }, guest);
  assert.strictEqual(err('match.list', {}, guest), 'FORBIDDEN');
  assert.strictEqual(err('admin.lead.list', {}, guest), 'FORBIDDEN');
});
step('Admin tạo 2 hội viên kèm mã kích hoạt; khách nhập mã', () => {
  const ra = ok('admin.member.create', { full_name: 'Nguyễn Văn An', phone: '0911111111', gender: 'male', package_code: 'G6' }, owner);
  const rb = ok('admin.member.create', { full_name: 'Trần Thị Bình', phone: '0922222222', gender: 'female', package_code: 'G6' }, owner);
  codeA = ra.member_code; codeB = rb.member_code;
  assert(ra.message.indexOf(ra.activation_code) > 0);
  a = ok('auth.login', uid('t_a')).session_token;
  b = ok('auth.login', uid('t_b')).session_token;
  assert.strictEqual(err('auth.activate', { code: 'SAIMA' }, a), 'INVALID_CODE');
  ok('auth.activate', { code: ra.activation_code }, a);
  ok('auth.activate', { code: rb.activation_code }, b);
  assert.strictEqual(err('auth.activate', { code: ra.activation_code }, b), 'INVALID_CODE');
  // Kích hoạt bằng số Zalo (mock trả 84912345678): khớp hồ sơ CLB tạo sẵn số 0912345678, chưa gắn Zalo
  const rv = ok('auth.login', { user_id: '1000000099' }).session_token;
  assert.strictEqual(err('auth.activatePhone', { access_token: 'x', phone_token: 'y' }, rv), 'NOT_FOUND');
  const rr = ok('admin.member.create', { full_name: 'Kiểm duyệt Zalo', phone: '0912345678', gender: 'male', package_code: 'G6' }, owner);
  assert.strictEqual(ok('auth.activatePhone', { access_token: 'x', phone_token: 'y' }, rv).member_code, String(rr.member_code));
  assert.strictEqual(err('auth.activatePhone', { access_token: 'x', phone_token: 'y' }, rv), 'VALIDATION');
});
step('Phải đồng ý điều khoản trước khi lưu hồ sơ', () => {
  assert.strictEqual(err('profile.save', { profile: { display_name: 'An' } }, a), 'CONSENT_REQUIRED');
  ok('consent.accept', {}, a); ok('consent.accept', {}, b);
});
function fillProfile(tok, gender, seeking, name, birth) {
  ok('photo.upload', { position: 1, original: IMG, blur: IMG, blur_light: IMG }, tok);
  return ok('profile.save', { profile: { display_name: name, gender, seeking_genders: [seeking], birth_date: birth, province_code: 'P01',
    zalo_phone: '0911111111', height_cm: 170, marital: 'single', bio: 'Thích đọc sách, đi bộ', photo_visibility: 'blur' },
  criteria: { age: { level: 'important', min: 25, max: 40 }, province: { level: 'nice', values: ['P01'] } }, submit: true }, tok);
}
step('Hồ sơ: chặn dưới 18 tuổi, chặn số điện thoại trong giới thiệu, gửi duyệt', () => {
  assert.strictEqual(err('profile.save', { profile: { birth_date: '2015-01-01' } }, a), 'VALIDATION');
  assert.strictEqual(err('profile.save', { profile: { bio: 'gọi em 0912345678 nhé' } }, a), 'MESSAGE_REJECTED');
  // Quy tắc bản 22: hồ sơ thiếu thông tin là bản nháp, chưa dùng được; đủ thông tin thì dùng ngay, không chờ admin
  assert.strictEqual(ok('profile.save', { profile: { display_name: 'An' } }, a).profile.review_status, 'draft');
  assert.strictEqual(err('invite.send', { to: codeB }, a), 'PROFILE_NOT_APPROVED');
  assert.strictEqual(fillProfile(a, 'male', 'female', 'An', '1992-05-10').profile.review_status, 'approved');
  assert.strictEqual(fillProfile(b, 'female', 'male', 'Bình', '1994-08-20').profile.review_status, 'approved');
});
step('Admin duyệt hồ sơ; gợi ý tính lại', () => {
  ok('admin.review.list', {}, owner);
  ok('admin.review.decide', { member_code: codeA, approve: true }, owner);
  ok('admin.review.decide', { member_code: codeB, approve: true }, owner);
  G.jobRecomputeQueue();
  const m = ok('match.list', {}, a);
  assert(m.items.length === 1 && String(m.items[0].member_code) === codeB, 'An phải thấy Bình: ' + JSON.stringify(m));
  const card = m.items[0];
  assert(!card.full_name && card.score === undefined, 'Không lộ tên và % hợp');
  // Tìm kiếm tự do: không cần đạt ngưỡng điểm; lọc giới tính sai thì không ra ai
  G.setCfg_('match_threshold', '101');
  assert.strictEqual(ok('match.list', { mode: 'search' }, a).items.length, 1, 'Tìm kiếm vẫn thấy Bình dù ngưỡng gợi ý quá cao');
  assert.strictEqual(ok('match.list', { mode: 'search', filters: { gender: 'male' } }, a).items.length, 0);
  G.setCfg_('match_threshold', '65');
  // Giới tính chỉ xét một chiều: người quan tâm Nữ thấy mọi hồ sơ Nữ, kể cả người đó đặt quan tâm Nam
  const sa = { seeking_genders: '["female"]', gender: 'female', criteria: {} };
  const sb = { seeking_genders: '["male"]', gender: 'female', criteria: {} };
  assert(G.pairScore_(sa, sb, {}) !== null, 'Quan tâm Nữ phải thấy hồ sơ Nữ');
  assert.strictEqual(G.pairScore_(sb, sa, {}), null, 'Quan tâm Nam thì không thấy hồ sơ Nữ');
});
let inv;
step('Gửi lời mời, nhận, chấp nhận → kết nối, lộ link Zalo', () => {
  assert.strictEqual(err('invite.send', { to: codeB, message: 'kết bạn zalo 0912345678' }, a), 'MESSAGE_REJECTED');
  ok('invite.send', { to: codeB, message: 'Chào Bình, mình muốn làm quen' }, a);
  assert(err('invite.send', { to: codeB }, a));
  const lst = ok('invite.list', {}, b);
  inv = (lst.received || lst.incoming || lst.items || [])[0];
  assert(inv, 'Bình có lời mời: ' + JSON.stringify(lst));
  ok('invite.respond', { inv_id: inv.inv_id, accept: true }, b);
  const conns = ok('conn.list', {}, a);
  const c = (conns.items || conns)[0];
  assert(c, 'Có kết nối');
  const prof = ok('conn.profile', { member_code: codeB }, a);
  assert(JSON.stringify(prof).indexOf('zalo.me/') > 0);
});
step('Hạn mức: nữ 10, nam 4', () => {
  const sb = ok('admin.member.stats', { member_code: codeB }, owner);
  const sa = ok('admin.member.stats', { member_code: codeA }, owner);
  assert.strictEqual(sb.connections, '1/10');
  assert.strictEqual(sa.connections, '1/4');
  assert.strictEqual(sa.invites_sent, 1);
});
step('Sự kiện: khách chỉ thấy sự kiện đã diễn ra; hội viên đăng ký; hàng chờ khi đông', () => {
  const future = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10) + 'T19:00:00';
  const past = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10) + 'T19:00:00';
  const evF = ok('admin.event.save', { title: 'Giao lưu cuối tuần', start_at: future, location: 'Hà Nội', capacity: 30, status: 'open' }, owner);
  ok('admin.event.save', { title: 'Picnic tháng trước', start_at: past, location: 'Ba Vì', status: 'closed', recap: 'Vui', recap_photos: [IMG] }, owner);
  const forGuest = ok('event.list', {}, guest);
  assert(forGuest.upcoming.length === 0 && forGuest.past.length === 1 && !forGuest.can_register, 'Khách chỉ thấy đã diễn ra');
  const forMember = ok('event.list', {}, a);
  assert(forMember.upcoming.length === 1 && forMember.can_register);
  assert.strictEqual(err('event.register', { event_id: evF.event_id }, guest), 'FORBIDDEN');
  ok('event.register', { event_id: evF.event_id }, a);
  assert(err('event.register', { event_id: evF.event_id }, a));
  // Đông người: khóa bận thì đăng ký vào hàng chờ, job xử lý sau
  lockBusy = true;
  const q = ok('event.register', { event_id: evF.event_id }, b);
  assert(q.queued && triggers.length >= 1, 'Phải vào hàng chờ và hẹn job: ' + JSON.stringify(q));
  assert.strictEqual(err('profile.save', { bio: 'x' }, b), 'SERVER_BUSY', 'Lệnh không xếp hàng vẫn báo bận');
  lockBusy = false;
  assert(!G.rows_('EventRegistrations').some(r => String(r.member_code) === codeB), 'Chưa ghi khi còn trong hàng chờ');
  G.jobDrainQueue();
  assert(G.rows_('EventRegistrations').some(r => String(r.member_code) === codeB && r.status === 'registered'), 'Job đã ghi đăng ký');
  assert(G.rows_('WriteQueue').every(r => r.status === 'done'));
  // Lệnh trong hàng chờ bị từ chối (đăng ký lần 2) → đánh dấu failed, không vỡ job
  lockBusy = true; ok('event.register', { event_id: evF.event_id }, b); lockBusy = false;
  G.jobDrainQueue();
  assert(G.rows_('WriteQueue').some(r => r.status === 'failed' && /đã đăng ký/.test(r.error)), 'Lỗi được ghi lại');
});
step('Thông báo qua Zalo Bot: liên kết bằng mã (chỉ chat riêng), gửi tin trong hàng đợi', () => {
  props.ZALO_BOT_TOKEN = 'bot-test'; props.BOT_FORWARD_KEY = 'fwd';
  const lc = ok('notify.linkCode', {}, a);
  const code = lc.code || lc.link_code;
  assert(/^KN-/.test(code), JSON.stringify(lc));
  const bad = G.doPost({ postData: { contents: JSON.stringify({ action: 'bot.webhook', key: 'sai', update: {} }) } });
  assert.strictEqual(JSON.parse(bad.getContent()).ok, false, 'Sai khóa phải bị từ chối');
  // Mã gửi trong nhóm: từ chối, không gắn kênh
  const nSent = sentBot.length;
  G.doPost({ postData: { contents: JSON.stringify({ action: 'bot.webhook', key: 'fwd', update: { message: { chat: { id: 'GROUP_X', chat_type: 'GROUP' }, text: code } } }) } });
  assert(!G.rows_('NotifyChannels').some(r => String(r.chat_id) === 'GROUP_X'), 'Không được gắn kênh vào nhóm');
  assert(sentBot.length === nSent + 1 && sentBot.at(-1).chat_id === 'GROUP_X' && /chat riêng/.test(sentBot.at(-1).text), 'Bot nhắc nhắn riêng');
  G.doPost({ postData: { contents: JSON.stringify({ action: 'bot.webhook', key: 'fwd', update: { message: { chat: { id: 'GROUP_X', chat_type: 'GROUP' }, text: 'xin chào' } } }) } });
  assert.strictEqual(sentBot.length, nSent + 1, 'Tin thường trong nhóm: bot im lặng');
  G.doPost({ postData: { contents: JSON.stringify({ action: 'bot.webhook', key: 'fwd', update: { message: { chat: { id: 'CHAT_A', chat_type: 'PRIVATE' }, text: code } } }) } });
  assert(ok('notify.status', {}, a).enabled || ok('notify.status', {}, a).status === 'active', 'Đã bật thông báo');
  ok('admin.member.bonus', { member_code: codeA, add: 1 }, owner);
  G.jobSendNotifications();
  assert(sentBot.some(m => m.chat_id === 'CHAT_A'), 'Có tin bot gửi tới An');
});
step('Thông báo quan trọng gửi ngay, không chờ job', () => {
  const before = sentBot.length;
  ok('admin.review.decide', { member_code: codeA, approve: true }, owner);
  assert.strictEqual(sentBot.length, before + 1, 'Tin duyệt hồ sơ phải gửi ngay');
  assert(G.rows_('Notifications').some(n => n.type === 'review_approved' && n.status === 'sent'));
});
step('Tính gợi ý cả đêm: ghi một lần, chạy tiếp được', () => {
  G.jobRecomputeSuggestions();
  G.jobRecomputeContinue();
  const s = G.rows_('Suggestions');
  assert(s.some(r => String(r.member_code) === codeA && JSON.parse(r.items_json).length >= 1), 'An có gợi ý');
  const codes = s.map(r => String(r.member_code));
  assert.strictEqual(new Set(codes).size, codes.length, 'Không trùng dòng');
});
step('Admin khóa tài khoản → không gọi được API', () => {
  ok('admin.member.lock', { member_code: codeA, reason: 'thử' }, owner);
  assert.strictEqual(err('invite.list', {}, a), 'FORBIDDEN');
  ok('admin.member.unlock', { member_code: codeA }, owner);
});
step('Job định kỳ và báo cáo chạy không lỗi', () => {
  G.jobExpireInvitations(); G.jobMemberships(); G.jobEvents(); G.jobCleanup(); G.jobRecomputeSuggestions(); G.installTriggers();
  G.jobBuildStats();
});
step('Danh mục bản CLB chốt, xã/phường, tỉnh giáp ranh', () => {
  G.menuUpdateCatalogs();
  const cats = ok('meta.catalogs', {}).catalogs;
  assert.strictEqual(cats.job_group.length, 14, 'Nhóm nghề 14');
  assert.strictEqual(cats.traits.length, 16, 'Tính cách 16');
  assert(cats.marital.some(x => x.code === 'separated') && cats.income_tier.some(x => x.code === 'na'));
  assert(cats.drinking && cats.relocate && cats.want_kids, 'Có 3 tiêu chí đặc biệt mới');
  assert(!cats.ward, 'Xã/phường không nằm trong meta.catalogs');
  const th = cats.province.find(x => x.label === 'Thanh Hóa').code;
  const wards = ok('meta.wards', { province_code: th }).items;
  assert(wards.length > 100 && wards.some(w => w.old.indexOf('Nga Sơn') >= 0), 'Tìm được theo huyện cũ Nga Sơn');
  assert.strictEqual(G.wardLabel_(wards[0].code), wards[0].label);
  assert(G.rows_('ProvinceNeighbors').length > 50, 'Có bảng tỉnh giáp ranh');
  assert(!G.rows_('Profiles').some(p => /"(kind|calm|active|honest|caring|simple)"/.test(p.traits)), 'Đã đổi mã tính cách cũ');
});
step('Con giáp theo Tết âm lịch; tiêu chí đặc biệt không khai tính 0,5', () => {
  assert.strictEqual(G.chiOf_('1990-01-26'), 'ti'); assert.strictEqual(G.chiOf_('1990-01-27'), 'ngo');
  assert.strictEqual(G.chiOf_('1985-01-20'), 'ty'); assert.strictEqual(G.chiOf_('1985-01-21'), 'suu');
  assert.strictEqual(G.criterionMatch_('drinking', { values: ['no'], level: 'nice' }, {}, {}), 0.5);
  assert.strictEqual(G.criterionMatch_('traits', { values: ['loyal', 'sincere', 'family', 'humor'], level: 'nice' }, { traits: '["loyal"]' }, {}), 0.25);
  assert.strictEqual(G.criterionMatch_('income', { min: 4, level: 'nice' }, { income_tier: 'na' }, {}), 0.5);
});
step('Xuất dữ liệu hội viên; ảnh mờ cho hội viên cũ', () => {
  const ex = ok('admin.member.export', { member_code: codeA }, owner);
  assert(ex.url && /du-lieu-ho-so-/.test(ex.name));
  assert.strictEqual(err('admin.member.export', { member_code: codeA }, a), 'FORBIDDEN');
  const ph = G.rows_('Photos').find(p => Number(p.position) === 1);
  G.update_('Photos', ph, { blur_file_id: '', blur_light_file_id: '' });
  const q = ok('admin.photo.blurQueue', {}, owner);
  assert(q.total >= 1 && q.items.some(i => i.photo_id === ph.photo_id));
  ok('admin.photo.setBlur', { photo_id: ph.photo_id, blur: IMG, blur_light: IMG }, owner);
  assert.strictEqual(ok('admin.photo.blurQueue', {}, owner).items.some(i => i.photo_id === ph.photo_id), false);
});
step('Mã phiên tự ký: sửa chữ ký hoặc hết hạn thì bị từ chối', () => {
  const t = a; assert(/^s2\./.test(t), 'Phiên mới dạng s2: ' + t);
  const p = t.split('.');
  assert.strictEqual(err('auth.me', {}, p.slice(0, 3).join('.') + '.' + '0'.repeat(64)), 'UNAUTHORIZED');
  assert.strictEqual(err('auth.me', {}, ['s2', '999999999', p[2], p[3]].join('.')), 'UNAUTHORIZED', 'Đổi Zalo ID phải hỏng chữ ký');
  assert.strictEqual(err('auth.me', {}, ['s2', p[1], '1000', p[3]].join('.')), 'UNAUTHORIZED', 'Hết hạn');
  ok('auth.me', {}, a);
});
step('Xóa tài khoản: cần xác nhận XOA', () => {
  assert(err('account.delete', { confirm: 'x' }, b));
  ok('account.delete', { confirm: 'XOA' }, b);
  assert(!G.rows_('Profiles').some(p => String(p.member_code) === codeB));
});
step('Hồ sơ đủ thông tin dùng được ngay (cả tài khoản kiểm duyệt)', () => {
  const rv = ok('admin.member.create', { full_name: 'Kiểm duyệt 9', phone: '0900000009', gender: 'male', package_code: 'G6' }, owner);
  const t = ok('auth.login', { user_id: '1000000077' }).session_token;
  ok('auth.activate', { code: rv.activation_code }, t);
  ok('consent.accept', {}, t);
  G.setCfg_('auto_approve_members', '4, ' + rv.member_code);
  assert.strictEqual(fillProfile(t, 'male', 'female', 'Kiểm duyệt', '1990-01-01').profile.review_status, 'approved');
  G.setCfg_('auto_approve_members', '');
});
step('Khu dữ liệu mẫu cho kiểm duyệt: tách khỏi hội viên thật, hồ sơ mẫu tự đồng ý lời mời', () => {
  const rv = ok('admin.member.create', { full_name: 'Kiểm duyệt nam', phone: '0900000010', gender: 'male', package_code: 'G6' }, owner);
  const t = ok('auth.login', { user_id: '1000000078' }).session_token;
  ok('auth.activate', { code: rv.activation_code }, t); ok('consent.accept', {}, t);
  const rcode = String(rv.member_code);
  G.setCfg_('auto_approve_members', rcode);
  fillProfile(t, 'male', 'female', 'Kiểm duyệt nam', '1990-01-01');
  resetRun(); assert(/hồ sơ mẫu/.test(G.seedReviewData({ male: rcode })));
  resetRun(); assert.strictEqual(G.seedReviewData({ male: rcode }), 'Đã có dữ liệu mẫu');
  const demo = new Set(G.rows_('Members').filter(m => String(m.zalo_id).indexOf('demo-') === 0).map(m => String(m.member_code)));
  assert.strictEqual(demo.size, 12);
  const sug = ok('match.list', { mode: 'suggest', page: 1, filters: {} }, t).items.map(c => String(c.member_code));
  const srch = ok('match.list', { mode: 'search', page: 1, filters: {} }, t).items.map(c => String(c.member_code));
  assert(srch.length >= 3 && srch.every(c => demo.has(c)), 'Kiểm duyệt chỉ thấy hồ sơ mẫu: ' + srch);
  assert(sug.every(c => demo.has(c)));
  const real = ok('match.list', { mode: 'search', page: 1, filters: { gender: 'female' } }, a).items.map(c => String(c.member_code));
  assert(!real.some(c => demo.has(c) || c === rcode), 'Hội viên thật không thấy khu mẫu');
  const inv = ok('invite.list', {}, t);
  assert.strictEqual(inv.received.filter(i => i.status === 'pending').length, 2);
  assert.strictEqual(ok('conn.list', {}, t).items.length, 1);
  const r = ok('invite.send', { to: srch[0], message: 'Chào bạn' }, t);
  assert.strictEqual(r.status, 'accepted');
  assert.strictEqual(err('invite.send', { to: codeA }, t), 'VALIDATION');
  const evR = ok('event.list', {}, t), evA = ok('event.list', {}, a);
  assert(evR.upcoming.some(e => /sự kiện mẫu/.test(e.title)) && evR.past.some(e => /sự kiện mẫu/.test(e.title)));
  assert(!evA.upcoming.concat(evA.past).some(e => /sự kiện mẫu/.test(e.title)), 'Hội viên thật không thấy sự kiện mẫu');
  // Bổ sung cho tài khoản kiểm duyệt chưa có gì: 2 lời mời chờ, 1 kết nối, 10 lượt cộng thêm; chạy lại không trùng
  resetRun(); G.seedReviewerSocial([rcode]); resetRun(); G.seedReviewerSocial([rcode]);
  assert.strictEqual(ok('invite.list', {}, t).received.filter(i => i.status === 'pending').length, 2);
  assert(ok('conn.list', {}, t).items.length >= 1);
  assert.strictEqual(Number(G.rows_('Members').find(m => String(m.member_code) === rcode).bonus_connections), 10);
  // Tài khoản kiểm duyệt vào được Quản trị nhưng chỉ thấy và thao tác trên dữ liệu mẫu
  const me = ok('auth.me', {}, t);
  assert.strictEqual(me.role, 'admin');
  const sum = ok('admin.summary', {}, t);
  assert.strictEqual(sum.stats_url, '');
  const ms = ok('admin.member.search', { q: '' }, t).map(m => String(m.member_code));
  assert(ms.length >= 12 && ms.every(c => demo.has(c) || c === rcode), 'Chỉ thấy hội viên mẫu: ' + ms);
  assert.strictEqual(err('admin.member.get', { member_code: codeA }, t), 'FORBIDDEN');
  assert(ok('admin.member.get', { member_code: srch[1] }, t).member);
  const leads = ok('admin.lead.list', {}, t);
  assert(leads.length === 3 && leads.every(l => /khách mẫu/.test(l.full_name)), 'Chỉ thấy khách mẫu');
  assert.strictEqual(err('conn.profile', { member_code: codeA }, t), 'NOT_CONNECTED');
  assert.strictEqual(err('admin.role.set', { member_code: srch[1], role: 'admin' }, t), 'FORBIDDEN');
  const before = G.rows_('Notifications').length;
  const ev = ok('admin.event.save', { title: 'Sự kiện thử của kiểm duyệt', start_at: '2027-02-01T09:00:00', location: 'Thanh Hóa', status: 'open' }, t);
  assert.strictEqual(G.rows_('Notifications').length, before, 'Không báo sự kiện mẫu cho hội viên thật');
  assert(!ok('event.list', {}, a).upcoming.some(e => e.event_id === ev.event_id), 'Hội viên thật không thấy sự kiện kiểm duyệt tạo');
  assert(ok('event.list', {}, t).upcoming.some(e => e.event_id === ev.event_id));
  const realSum = ok('admin.summary', {}, owner);
  assert(realSum.stats_url !== undefined);
  G.setCfg_('auto_approve_members', '');
});
step('Zalo báo người dùng rút đồng ý: xóa hồ sơ hội viên và đăng ký khách', () => {
  const post = body => JSON.parse(G.doPost({ postData: { contents: JSON.stringify(body) } }).getContent());
  assert.strictEqual(post({ action: 'miniapp.webhook', key: 'sai', event: {} }).error, 'forbidden');
  assert(G.rows_('Leads').some(l => String(l.zalo_id) === '1000000004'), 'khách có đăng ký');
  const r = post({ action: 'miniapp.webhook', key: 'fwd', event: { event: 'user.revoke.consent', appId: '1', userId: '1000000004', timestamp: 1 } });
  assert(r.ok && r.leads >= 1, JSON.stringify(r));
  G.invalidate_('Leads');
  assert(!G.rows_('Leads').some(l => String(l.zalo_id) === '1000000004'), 'đã xóa đăng ký khách');
  const r2 = post({ action: 'miniapp.webhook', key: 'fwd', event: { event: 'user.revoke.consent', appId: '1', userId: '1000000002', timestamp: 1 } });
  assert(r2.member, JSON.stringify(r2));
  G.invalidate_('Profiles');
  assert(!G.rows_('Profiles').some(p => String(p.member_code) === codeA), 'đã xóa hồ sơ An');
});
console.log('\n' + passed + ' bước đạt.');
