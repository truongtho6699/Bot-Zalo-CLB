/**
 * Lớp đọc/ghi Google Sheets. Mỗi tab có dòng 1 là tiêu đề cột (SHEETS trong 00_Config).
 * Đọc cả tab một lần mỗi lượt chạy rồi giữ trong bộ nhớ (_tableCache).
 */

let _ss = null;
const _tableCache = {};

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

function insert_(name, obj) {
  const t = table_(name);
  const now = nowIso_();
  if (t.headers.indexOf('created_at') >= 0 && !obj.created_at) obj.created_at = now;
  if (t.headers.indexOf('updated_at') >= 0 && !obj.updated_at) obj.updated_at = now;
  const line = t.headers.map(h => (obj[h] === undefined || obj[h] === null) ? '' : obj[h]);
  const sh = sheet_(name);
  sh.appendRow(line);
  const rec = Object.assign({ _row: sh.getLastRow() }, blankRecord_(t.headers), obj);
  t.rows.push(rec);
  return rec;
}

function blankRecord_(headers) { const o = {}; headers.forEach(h => { o[h] = ''; }); return o; }

/** Cập nhật một dòng đã đọc (rec có _row). Chỉ ghi các cột trong patch. */
function update_(name, rec, patch) {
  const t = table_(name);
  if (t.headers.indexOf('updated_at') >= 0 && patch.updated_at === undefined) patch.updated_at = nowIso_();
  const sh = sheet_(name);
  Object.keys(patch).forEach(k => {
    const col = t.headers.indexOf(k);
    if (col < 0) return;
    sh.getRange(rec._row, col + 1).setValue(patch[k] === null ? '' : patch[k]);
    rec[k] = patch[k];
  });
  return rec;
}

/** Xóa dòng (dùng cho Sessions, Blocks…). Xóa từ dưới lên để không lệch số dòng. */
function deleteRows_(name, pred) {
  const t = table_(name);
  const sh = sheet_(name);
  const targets = t.rows.filter(pred).map(r => r._row).sort((a, b) => b - a);
  targets.forEach(r => sh.deleteRow(r));
  delete _tableCache[name];
  return targets.length;
}

/** Ghi đè cả tab (dùng cho Suggestions, báo cáo). */
function rewrite_(name, objects) {
  const t = table_(name);
  const sh = sheet_(name);
  const last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, Math.max(sh.getLastColumn(), 1)).clearContent();
  if (objects.length) {
    const data = objects.map(o => t.headers.map(h => (o[h] === undefined || o[h] === null) ? '' : o[h]));
    sh.getRange(2, 1, data.length, t.headers.length).setValues(data);
  }
  delete _tableCache[name];
}

function invalidate_(name) { delete _tableCache[name]; }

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
