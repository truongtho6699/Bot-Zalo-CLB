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
vm.runInContext(src + '\n;this.__g = { doPost, update_, menuUpdateCatalogs, chiOf_, criterionMatch_, pairScore_, wardLabel_, menuSetup, jobRecomputeSuggestions, jobRecomputeQueue, jobSendNotifications, jobExpireInvitations, jobMemberships, jobEvents, jobCleanup, jobBuildStats, jobRecomputeContinue, jobDrainQueue, saveSuggestions_, installTriggers, setStaffPin_, apiAdminMemberCreate_, apiAdminMemberGrant_, setCfg_, rows_, invalidate_, ROLE };', sandbox, { filename: 'gas-bundle.js' });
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


// Local-only UI harness using the actual GAS handlers and in-memory Google services.
const http = require('node:http');
vm.runInContext('ss_().toast = function(){}', sandbox);
G.menuSetup();
G.setCfg_('owner_zalo_id','1000000001');
const owner = ok('auth.login',{user_id:'1000000001'});
const member = ok('admin.member.create',{full_name:'Hoi vien test',phone:'0900000001',gender:'male',package_code:'G6'},owner.session_token);
const session = ok('auth.login',{user_id:'1000000099'});
ok('auth.activate',{code:member.activation_code},session.session_token);
ok('consent.accept',{},session.session_token);
session.account = ok('auth.me',{},session.session_token);
const meta = ok('meta.catalogs',{});
const sessions = {member:{token:session.session_token,account:session.account,meta,metaAt:Date.now()},owner:{token:owner.session_token,account:owner.account,meta,metaAt:Date.now()}};
const root=path.resolve(__dirname,'../miniapp/www');
const fixtureFile=process.env.FIXTURE_PATH || '/tmp/clb-ui-fixtures.json';
fs.writeFileSync(fixtureFile,JSON.stringify(sessions));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg'};
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1:8137');
 if(req.method==='POST' && u.pathname==='/api'){
  let data='';req.on('data',c=>data+=c);req.on('end',()=>{
    try {const q=JSON.parse(data);const r=call(q.action,q.data||{},q.token);if(q.action==='profile.save'||q.action==='photo.upload')G.jobRecomputeQueue();res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(r));console.log(q.action,r.ok?'OK':r.error?.code);}
    catch(e){res.writeHead(500);res.end(JSON.stringify({ok:false,error:{code:'TEST_SERVER',message:String(e)}}));}
  });return;
 }
 let file=u.pathname.includes('/assets/') ? path.join(root,'assets',path.basename(u.pathname)) : u.pathname.endsWith('app-config.json')?path.join(root,'app-config.json'):path.join(root,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));
}).listen(8137,'127.0.0.1',()=>console.log('UI test server ready at http://127.0.0.1:8137'));
