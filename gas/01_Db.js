/**
 * Lớp đọc/ghi Google Sheets. Mỗi tab có dòng 1 là tiêu đề cột (SHEETS trong 00_Config).
 * Đọc cả tab một lần mỗi lượt chạy rồi giữ trong bộ nhớ (_tableCache).
 */

let _ss = null;
const _tableCache = {};
/**
 * Bộ đệm bảng dùng chung giữa các lượt gọi (CacheService), bật cho mọi API (doPost đặt _sharedRead = true); job nền đọc thẳng Sheet.
 * Bộ đệm của một tab chỉ được lưu khi tab đó không có lệnh ghi trong 90 giây, nên trong lúc đông, tab đang được ghi luôn đọc thẳng Sheet.
 * Đọc một tab 2.000–5.000 dòng từ Sheets mất 0,3–1,5 giây; lấy từ bộ đệm chỉ vài chục ms.
 * Mọi lệnh ghi qua lớp này (insert_/update_/deleteRows_/rewrite_/invalidate_) và sửa tay trên Sheet (onEdit) đều xóa bộ đệm của tab đó.
 * API ghi dùng bản đệm thì update_ đối chiếu dòng với Sheet trước khi ghi; deleteRows_ luôn đọc thẳng Sheet.
 */
let _sharedRead = false;
const SHARED_TTL = 1800;           // giây
const SHARED_CHUNK = 30000;        // ký tự mỗi khóa (< 100 KB kể cả chữ có dấu)
const SHARED_TABLES = ['Members', 'Profiles', 'Photos', 'Criteria', 'Consents', 'Invitations', 'Connections', 'Blocks',
  'Suggestions', 'NotifyChannels', 'Events', 'EventRegistrations', 'Packages', 'Catalogs', 'ProvinceNeighbors', 'Config', 'Leads', 'Subscriptions'];

function sharedGet_(name) {
  if (!_sharedRead || SHARED_TABLES.indexOf(name) < 0) return null;
  try {
    const cache = CacheService.getScriptCache();
    const v = cache.get('tv_' + name);
    if (!v) return null;
    const meta = v.split('|'); // version|chunks
    const keys = []; for (let i = 0; i < Number(meta[1]); i++) keys.push('tc_' + name + '_' + meta[0] + '_' + i);
    const got = cache.getAll(keys);
    let s = '';
    for (let i = 0; i < keys.length; i++) { if (got[keys[i]] === undefined || got[keys[i]] === null) return null; s += got[keys[i]]; }
    return JSON.parse(s);
  } catch (e) { return null; }
}
function sharedPut_(name, t, t0) {
  if (!_sharedRead || SHARED_TABLES.indexOf(name) < 0) return;
  try {
    // Có lệnh ghi xảy ra trong lúc mình đang đọc Sheet thì không lưu (tránh lưu bản cũ)
    const tg = Number(CacheService.getScriptCache().get('tg_' + name) || 0);
    if (tg >= t0 || Date.now() - tg < 90000) return; // vừa có lệnh ghi (có thể chưa lưu xong): chưa đệm
    const s = JSON.stringify({ name: t.name, headers: t.headers, rows: t.rows });
    const n = Math.ceil(s.length / SHARED_CHUNK);
    if (n > 300) return; // quá lớn, đọc thẳng Sheet
    const ver = String(Date.now() % 1e9);
    const cache = CacheService.getScriptCache();
    let batch = {};
    for (let i = 0; i < n; i++) {
      batch['tc_' + name + '_' + ver + '_' + i] = s.slice(i * SHARED_CHUNK, (i + 1) * SHARED_CHUNK);
      if (Object.keys(batch).length === 40 || i === n - 1) { cache.putAll(batch, SHARED_TTL); batch = {}; }
    }
    cache.put('tv_' + name, ver + '|' + n, SHARED_TTL);
  } catch (e) { /* bộ đệm đầy: bỏ qua */ }
}
const _touched = {};
/** Xóa bộ đệm dùng chung của một tab (sau khi ghi). doPost gọi lại sau khi flush để chặn lượt đọc chen giữa. */
function sharedTouch_(name) {
  _touched[name] = 1;
  try { const c = CacheService.getScriptCache(); c.put('tg_' + name, String(Date.now()), SHARED_TTL + 60); c.remove('tv_' + name); } catch (e) { /* bỏ qua */ }
}
function sharedTouchAll_() { Object.keys(_touched).forEach(sharedTouch_); }

function ss_() {
  if (_ss) return _ss;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  _ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!_ss) throw apiError_('SERVER_BUSY', 'Chưa gắn Google Sheet. Đặt SPREADSHEET_ID trong Script Properties.');
  return _ss;
}

function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw apiError_('SERVER_BUSY', 'Thiếu tab ' + name + '. Chạy menu CLB → Cài đặt lần đầu.');
  return sh;
}

/** Trả về {headers, rows:[{...,_row}]} của một tab. */
function table_(name) {
  if (_tableCache[name]) return _tableCache[name];
  const shared = sharedGet_(name);
  if (shared) { shared.fromShared = true; _tableCache[name] = shared; return shared; }
  const t0 = Date.now();
  const sh = sheet_(name);
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  const headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  // Tự thêm cột mới khai báo trong SHEETS (bản cập nhật) vào cuối dòng tiêu đề
  const missing = (SHEETS[name] || []).filter(h => headers.indexOf(h) < 0);
  if (headers.length && missing.length) {
    sh.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]);
    missing.forEach(h => headers.push(h));
  }
  const rows = [];
  if (lastRow > 1) {
    const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
    for (let i = 0; i < values.length; i++) {
      const o = { _row: i + 2 };
      for (let j = 0; j < headers.length; j++) o[headers[j]] = normCell_(values[i][j]);
      rows.push(o);
    }
  }
  const t = { name: name, headers: headers, rows: rows };
  _tableCache[name] = t;
  putHeaders_(name, headers);
  if (!missing.length) sharedPut_(name, t, t0);
  return t;
}

function normCell_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, "yyyy-MM-dd'T'HH:mm:ss");
  return v === null || v === undefined ? '' : v;
}

function rows_(name) { return table_(name).rows; }
function find_(name, pred) { return rows_(name).find(pred) || null; }
function filter_(name, pred) { return rows_(name).filter(pred); }
function byKey_(name, key, value) { return find_(name, r => String(r[key]) === String(value)); }

/** Tiêu đề cột của tab (không đọc dữ liệu): lấy từ bảng đã đọc, bộ đệm 6 giờ, hoặc đọc riêng dòng 1. */
function headers_(name) {
  if (_tableCache[name]) return _tableCache[name].headers;
  const cache = CacheService.getScriptCache();
  const hit = cache.get('th_' + name);
  if (hit) return JSON.parse(hit);
  const sh = sheet_(name);
  const lastCol = sh.getLastColumn();
  const headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  const missing = (SHEETS[name] || []).filter(h => headers.indexOf(h) < 0);
  if (missing.length) return table_(name).headers; // cần thêm cột: để table_ lo
  putHeaders_(name, headers);
  return headers;
}
function putHeaders_(name, headers) {
  try { CacheService.getScriptCache().put('th_' + name, JSON.stringify(headers), 21600); } catch (e) { /* bỏ qua */ }
}

/** Thêm một dòng. Không cần đọc cả tab.
 * Lưu ý: appendRow KHÔNG an toàn khi nhiều lượt chạy cùng lúc (thử tải 13/12: 50 lượt cùng thêm thì mất dòng),
 * nên mọi lệnh thêm dòng phải nằm trong khóa: khóa chung (lệnh ghi) hoặc withAppendLock_ (đăng nhập, hàng chờ). */
function insert_(name, obj) {
  const t = _tableCache[name] || null;
  const headers = headers_(name);
  const now = nowIso_();
  if (headers.indexOf('created_at') >= 0 && !obj.created_at) obj.created_at = now;
  if (headers.indexOf('updated_at') >= 0 && !obj.updated_at) obj.updated_at = now;
  const line = headers.map(h => (obj[h] === undefined || obj[h] === null) ? '' : obj[h]);
  const sh = sheet_(name);
  sh.appendRow(line);
  sharedTouch_(name);
  const rec = Object.assign(blankRecord_(headers), obj, { _row: sh.getLastRow(), _verified: true });
  if (t) t.rows.push(rec);
  return rec;
}

function blankRecord_(headers) { const o = {}; headers.forEach(h => { o[h] = ''; }); return o; }

/** Cập nhật một dòng đã đọc (rec có _row). Chỉ ghi các cột trong patch. */
function update_(name, rec, patch) {
  const t = table_(name);
  if (t.headers.indexOf('updated_at') >= 0 && patch.updated_at === undefined) patch.updated_at = nowIso_();
  const sh = sheet_(name);
  if (!rec._row) throw apiError_('SERVER_BUSY', 'Dữ liệu vừa thay đổi, vui lòng thử lại');
  if (t.fromShared && !rec._verified) verifyRow_(name, t, rec, sh);
  Object.keys(patch).forEach(k => {
    const col = t.headers.indexOf(k);
    if (col < 0) return;
    sh.getRange(rec._row, col + 1).setValue(patch[k] === null ? '' : patch[k]);
    rec[k] = patch[k];
  });
  sharedTouch_(name);
  return rec;
}

/** Dòng đọc từ bộ đệm: đối chiếu với Sheet (đề phòng có người xóa/chèn dòng trên Sheet). Lệch thì bỏ bộ đệm, báo bận để app thử lại. */
function verifyRow_(name, t, rec, sh) {
  const vals = sh.getRange(rec._row, 1, 1, t.headers.length).getValues()[0];
  for (let j = 0; j < t.headers.length; j++) {
    if (String(normCell_(vals[j])) !== String(rec[t.headers[j]])) {
      delete _tableCache[name]; sharedTouch_(name);
      throw apiError_('SERVER_BUSY', 'Dữ liệu vừa thay đổi, vui lòng thử lại');
    }
  }
  rec._verified = true;
}

/** Xóa dòng (dùng cho Sessions, Blocks…). Xóa từ dưới lên để không lệch số dòng. */
function deleteRows_(name, pred) {
  if (_tableCache[name] && _tableCache[name].fromShared) delete _tableCache[name];
  const saved = _sharedRead; _sharedRead = false;
  let t; try { t = table_(name); } finally { _sharedRead = saved; }
  const sh = sheet_(name);
  const targets = t.rows.filter(pred).map(r => r._row).sort((a, b) => b - a);
  targets.forEach(r => sh.deleteRow(r));
  delete _tableCache[name];
  if (targets.length) sharedTouch_(name);
  return targets.length;
}

/** Ghi đè cả tab (dùng cho Suggestions, báo cáo). */
function rewrite_(name, objects) {
  const headers = headers_(name);
  const sh = sheet_(name);
  const last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, Math.max(sh.getLastColumn(), 1)).clearContent();
  if (objects.length) {
    const data = objects.map(o => headers.map(h => (o[h] === undefined || o[h] === null) ? '' : o[h]));
    sh.getRange(2, 1, data.length, headers.length).setValues(data);
  }
  delete _tableCache[name];
  sharedTouch_(name);
}

function invalidate_(name) { delete _tableCache[name]; sharedTouch_(name); }

/** Cấu hình: tab Config (key,value). Đọc 1 lần mỗi lượt chạy. */
let _cfg = null;
function cfg_(key) {
  if (!_cfg) {
    _cfg = {};
    try { rows_('Config').forEach(r => { _cfg[r.key] = String(r.value); }); } catch (e) { /* chưa cài đặt */ }
  }
  if (_cfg[key] !== undefined && _cfg[key] !== '') return _cfg[key];
  return DEFAULT_CONFIG[key] ? DEFAULT_CONFIG[key][0] : '';
}
function cfgNum_(key) { return Number(cfg_(key)) || 0; }
function setCfg_(key, value) {
  const r = byKey_('Config', 'key', key);
  if (r) update_('Config', r, { value: value }); else insert_('Config', { key: key, value: value });
  if (_cfg) _cfg[key] = String(value);
}

function secret_(key) { return PropertiesService.getScriptProperties().getProperty(key) || ''; }

/**
 * Khóa riêng cho các lệnh chỉ thêm dòng nhanh (phiên đăng nhập, hàng chờ ghi): tách khỏi khóa chung để không phải
 * xếp sau các lệnh ghi dài. Web app chạy bằng một tài khoản (chủ CLB) nên khóa người dùng có tác dụng như một khóa chung thứ hai.
 * Trả về kết quả fn, hoặc ném SERVER_BUSY nếu chờ quá ms.
 */
function withAppendLock_(ms, fn) {
  const lock = LockService.getUserLock();
  if (!lock.tryLock(ms)) throw apiError_('SERVER_BUSY', 'Hệ thống đang bận, vui lòng thử lại');
  try { const r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

function log_(actor, action, target, detail) {
  try {
    sheet_('Logs').appendRow([nowIso_(), actor || '', action, target || '', typeof detail === 'string' ? detail : JSON.stringify(detail || '')]);
  } catch (e) { console.error(e); }
}

/** Mã tự tăng dạng PREFIX-yyyyMMdd-0001 */
function newId_(prefix) {
  return prefix + '-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd') + '-' +
    Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
}

/** Mã hồ sơ số tự tăng tiếp nối mã lớn nhất. */
function nextMemberCode_() {
  let max = 0;
  rows_('Members').forEach(r => { const n = Number(r.member_code); if (n > max) max = n; });
  return String(max + 1);
}
