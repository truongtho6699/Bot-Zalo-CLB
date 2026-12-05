/** Tiện ích chung: thời gian, mã, lỗi API, chuẩn hóa chuỗi. */

function nowIso_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function todayVn_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function addDaysIso_(days) { return Utilities.formatDate(new Date(Date.now() + days * 864e5), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function addDaysTo_(iso, days) {
  const base = iso ? parseIso_(iso) : new Date();
  const from = base.getTime() > Date.now() ? base : new Date();
  return Utilities.formatDate(new Date(from.getTime() + days * 864e5), TZ, "yyyy-MM-dd'T'HH:mm:ss");
}
/** Chuỗi 'yyyy-MM-ddTHH:mm:ss' theo giờ Việt Nam → Date */
function parseIso_(s) {
  if (!s) return null;
  if (s instanceof Date) return s;
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return new Date(s);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], (+m[4] || 0) - 7, +m[5] || 0, +m[6] || 0));
}
function isPast_(iso) { const d = parseIso_(iso); return !!d && d.getTime() < Date.now(); }

function ageFrom_(birthDate) {
  const d = parseIso_(birthDate);
  if (!d) return null;
  const now = new Date(Date.now() + 7 * 36e5);
  const b = new Date(d.getTime() + 7 * 36e5);
  let age = now.getUTCFullYear() - b.getUTCFullYear();
  if (now.getUTCMonth() < b.getUTCMonth() || (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() < b.getUTCDate())) age--;
  return age;
}
function birthYear_(birthDate) { const m = String(birthDate || '').match(/^(\d{4})/); return m ? Number(m[1]) : null; }

function sha256_(s) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
function randomToken_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
/** Mã dễ đọc, bỏ ký tự dễ nhầm (0/O, 1/I). */
function randomCode_(len) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}

function normalizePhone_(p) {
  let s = String(p || '').replace(/\D/g, '');
  if (s.indexOf('84') === 0 && s.length === 11) s = '0' + s.slice(2);
  return /^0\d{9}$/.test(s) ? s : '';
}

/** Bỏ dấu tiếng Việt, viết thường. */
function stripVn_(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function apiError_(code, message, extra) {
  const e = new Error(message || code);
  e.apiCode = code;
  e.extra = extra || null;
  return e;
}

function parseJson_(s, fallback) {
  if (s === '' || s === null || s === undefined) return fallback;
  if (typeof s === 'object') return s;
  try { return JSON.parse(s); } catch (e) { return fallback; }
}

function bool_(v) { return v === true || v === 'TRUE' || v === 'true' || v === 1 || v === '1'; }

function pick_(o, keys) { const r = {}; keys.forEach(k => { if (o[k] !== undefined) r[k] = o[k]; }); return r; }

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
