/**
 * Cài đặt trên Google Sheet: menu CLB, tạo tab, dữ liệu mẫu, thao tác quản trị cho Phương án 1.
 */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Góc Kết Nối')
    .addItem('1. Cài đặt lần đầu (tạo tab, danh mục)', 'menuSetup')
    .addItem('2. Cài job định kỳ', 'menuInstallTriggers')
    .addItem('3. Đặt khóa bí mật (Zalo, Bot)', 'menuSetSecrets')
    .addSeparator()
    .addItem('Duyệt hồ sơ đang chọn (tab Profiles)', 'menuApproveSelected')
    .addItem('Từ chối hồ sơ đang chọn (tab Profiles)', 'menuRejectSelected')
    .addItem('Nâng khách đang chọn lên hội viên (tab Leads)', 'menuGrantLead')
    .addItem('Gia hạn hội viên đang chọn (tab Members)', 'menuGrantMember')
    .addItem('Tạo mã kích hoạt cho hội viên đang chọn (tab Members)', 'menuActivationCode')
    .addItem('Cộng lượt kết nối cho hội viên đang chọn (tab Members)', 'menuBonus')
    .addSeparator()
    .addItem('Đặt PIN quản trị cho chủ CLB', 'menuSetOwnerPin')
    .addItem('Đặt PIN quản trị cho CTV/admin đang chọn (tab Members)', 'menuSetStaffPin')
    .addSeparator()
    .addItem('Nhập dữ liệu hội viên cũ (tab Import_Legacy)', 'menuImportLegacy')
    .addItem('Cập nhật báo cáo ngay', 'jobBuildStats')
    .addItem('Tính lại toàn bộ gợi ý', 'menuRecomputeAll')
    .addItem('Cập nhật danh mục theo bản CLB chốt', 'menuUpdateCatalogs')
    .addItem('Làm mới bộ đệm (sau khi sửa cột/xóa dòng trên Sheet)', 'menuClearCaches')
    .addToUi();
}

/** Sửa tab Config, Packages, Catalogs trên Sheet thì xóa cache danh mục để app thấy ngay. */
function onEdit(e) {
  const name = e && e.range ? e.range.getSheet().getName() : '';
  if (name) sharedTouch_(name); // admin sửa tay trên Sheet: bỏ bộ đệm của tab
  if (['Config', 'Packages', 'Catalogs', 'ProvinceNeighbors'].indexOf(name) >= 0) {
    CacheService.getScriptCache().remove('meta_catalogs');
  }
}

/** Xóa toàn bộ bộ đệm bảng, tiêu đề cột và danh mục: dùng sau khi thêm/xóa cột hoặc dòng trực tiếp trên Sheet. */
function menuClearCaches() {
  Object.keys(SHEETS).forEach(name => sharedTouch_(name));
  CacheService.getScriptCache().remove('meta_catalogs');
  try { toast_('Đã làm mới bộ đệm'); } catch (e) { /* chạy từ trình soạn thảo */ }
  return 'ok';
}

function ui_() { return SpreadsheetApp.getUi(); }
function toast_(msg) { ss_().toast(msg, 'Góc Kết Nối', 6); }

function menuSetup() {
  const ss = ss_();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SHEETS[name];
    const cur = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String) : [];
    const missing = headers.filter(h => cur.indexOf(h) < 0);
    if (!cur.length || (cur.length === 1 && !cur[0])) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    else if (missing.length) sh.getRange(1, cur.length + 1, 1, missing.length).setValues([missing]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold').setBackground('#f3f3f3');
    // Cột ngày/mã để dạng chữ để Sheets không tự đổi định dạng
    sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), sh.getLastColumn()).setNumberFormat('@');
  });
  _tableCache && Object.keys(_tableCache).forEach(k => delete _tableCache[k]);
  Object.keys(DEFAULT_CONFIG).forEach(k => {
    if (!byKey_('Config', 'key', k)) insert_('Config', { key: k, value: DEFAULT_CONFIG[k][0], note: DEFAULT_CONFIG[k][1] });
  });
  if (!rows_('Packages').length) {
    insert_('Packages', { package_code: 'G3', name: 'Gói 3 tháng', days: 90, active: 'TRUE', note: '' });
    insert_('Packages', { package_code: 'G6', name: 'Gói 6 tháng', days: 180, active: 'TRUE', note: '' });
    insert_('Packages', { package_code: 'G12', name: 'Gói 12 tháng', days: 365, active: 'TRUE', note: '' });
  }
  if (!rows_('Catalogs').length) seedCatalogs_();
  seedNeighbors_();
  if (!PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')) {
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  }
  photoRoot_();
  toast_('Đã tạo đủ tab và danh mục. Tiếp theo: đặt khóa bí mật và cài job.');
}

function menuInstallTriggers() { toast_(installTriggers()); }

function menuSetSecrets() {
  const ui = ui_();
  const props = PropertiesService.getScriptProperties();
  const labels = {
    ZALO_APP_SECRET: 'Secret key của ứng dụng Zalo (developers.zalo.me → ứng dụng → Thiết lập)',
    ZALO_BOT_TOKEN: 'Token Zalo Bot (bot.zaloplatforms.com)',
    BOT_FORWARD_KEY: 'Khóa nội bộ giữa Cloudflare Worker và Apps Script (tự đặt chuỗi dài bất kỳ)',
    BOT_USERNAME: 'Tên bot hiển thị trong app (không bắt buộc)',
  };
  SECRET_KEYS.forEach(k => {
    const r = ui.prompt(k, labels[k] + '\nBỏ trống để giữ nguyên.', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() === ui.Button.OK && r.getResponseText().trim()) props.setProperty(k, r.getResponseText().trim());
  });
  toast_('Đã lưu khóa vào Script Properties.');
}

/** Dòng đang chọn trên tab name → bản ghi */
function selectedRecord_(name) {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== name) throw new Error('Hãy mở tab ' + name + ' và chọn một dòng');
  const row = sh.getActiveRange().getRow();
  const rec = rows_(name).find(r => r._row === row);
  if (!rec) throw new Error('Dòng đang chọn không có dữ liệu');
  return rec;
}
function sheetCtx_() {
  let email = 'sheet';
  try { email = Session.getActiveUser().getEmail() || 'sheet'; } catch (e) { /* thiếu quyền userinfo.email: ghi 'sheet' */ }
  return { code: '', zaloId: 'sheet:' + email, role: ROLE.OWNER, member: null };
}

function menuApproveSelected() {
  const p = selectedRecord_('Profiles');
  apiAdminReviewDecide_(sheetCtx_(), { member_code: p.member_code, approve: true });
  toast_('Đã duyệt hồ sơ #' + p.member_code);
}
function menuRejectSelected() {
  const p = selectedRecord_('Profiles');
  const r = ui_().prompt('Lý do từ chối hồ sơ #' + p.member_code, ui_().ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui_().Button.OK) return;
  apiAdminReviewDecide_(sheetCtx_(), { member_code: p.member_code, approve: false, reason: r.getResponseText() });
  toast_('Đã gửi yêu cầu sửa cho #' + p.member_code);
}
function askPackage_() {
  const list = rows_('Packages').filter(p => bool_(p.active)).map(p => p.package_code + ' (' + p.name + ')').join(', ');
  const r = ui_().prompt('Mã gói', 'Các gói: ' + list, ui_().ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui_().Button.OK ? r.getResponseText().trim().toUpperCase() : '';
}
function menuGrantLead() {
  const l = selectedRecord_('Leads');
  const pkg = askPackage_(); if (!pkg) return;
  const res = apiAdminMemberGrant_(sheetCtx_(), { lead_id: l.lead_id, package_code: pkg });
  ui_().alert('Đã tạo hội viên #' + res.member_code + ', hạn ' + res.expires_at);
}
function menuGrantMember() {
  const m = selectedRecord_('Members');
  const pkg = askPackage_(); if (!pkg) return;
  const res = apiAdminMemberGrant_(sheetCtx_(), { member_code: m.member_code, package_code: pkg });
  toast_('Đã gia hạn #' + res.member_code + ' đến ' + res.expires_at);
}
function menuActivationCode() {
  const m = selectedRecord_('Members');
  const code = createActivationCode_(m.member_code, cfgNum_('activation_code_days'), 'sheet');
  ui_().alert('Tin nhắn gửi hội viên', activationMessage_(m.full_name, m.member_code, code), ui_().ButtonSet.OK);
}
function menuBonus() {
  const m = selectedRecord_('Members');
  const r = ui_().prompt('Cộng thêm bao nhiêu lượt kết nối cho #' + m.member_code + '?', ui_().ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui_().Button.OK) return;
  const res = apiAdminMemberBonus_(sheetCtx_(), { member_code: m.member_code, add: Number(r.getResponseText()) });
  toast_('Lượt: ' + res.quota.connections_used + '/' + res.quota.connections_max);
}
function askPin_(who) {
  const r = ui_().prompt('PIN quản trị cho ' + who, 'Nhập 6–12 chữ số. Người này nhập PIN trong Mini App để mở trang quản trị.', ui_().ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui_().Button.OK ? r.getResponseText().trim() : '';
}
function menuSetOwnerPin() {
  const zid = String(cfg_('owner_zalo_id') || '');
  if (!zid) throw new Error('Chưa có owner_zalo_id trong tab Config');
  const pin = askPin_('chủ CLB'); if (!pin) return;
  setStaffPin_(zid, pin);
  toast_('Đã đặt PIN cho chủ CLB');
}
function menuSetStaffPin() {
  const m = selectedRecord_('Members');
  if (STAFF_ROLES.indexOf(m.role) < 0) throw new Error('Hội viên #' + m.member_code + ' không phải CTV/admin (cột role)');
  if (!m.zalo_id) throw new Error('Hội viên #' + m.member_code + ' chưa kích hoạt Zalo');
  const pin = askPin_('#' + m.member_code + ' ' + m.full_name); if (!pin) return;
  setStaffPin_(String(m.zalo_id), pin);
  toast_('Đã đặt PIN cho #' + m.member_code);
}

function menuRecomputeAll() {
  jobRecomputeSuggestions();
  toast_('Đã tính lượt đầu. Nếu còn người chưa tính, hệ thống tự chạy tiếp sau 1 phút.');
}

/**
 * Danh mục theo bản CLB đã chốt (25/11/2026). 34 tỉnh/thành sau sắp xếp 2025; 3.321 xã/phường nằm trong 16_Data_Wards
 * (admin có thể thêm dòng catalog=ward, parent_code=mã tỉnh nếu thiếu).
 */
const PROVINCE_NAMES = ['Hà Nội', 'Huế', 'Lai Châu', 'Điện Biên', 'Sơn La', 'Lạng Sơn', 'Quảng Ninh', 'Thanh Hóa', 'Nghệ An', 'Hà Tĩnh',
  'Cao Bằng', 'Tuyên Quang', 'Lào Cai', 'Thái Nguyên', 'Phú Thọ', 'Bắc Ninh', 'Hưng Yên', 'Hải Phòng', 'Ninh Bình', 'Quảng Trị',
  'Đà Nẵng', 'Quảng Ngãi', 'Gia Lai', 'Khánh Hòa', 'Lâm Đồng', 'Đắk Lắk', 'TP. Hồ Chí Minh', 'Đồng Nai', 'Tây Ninh', 'Cần Thơ',
  'Vĩnh Long', 'Đồng Tháp', 'Cà Mau', 'An Giang'];
const CATALOG_DEFAULTS = {
  marital: [['single', 'Độc thân'], ['divorced', 'Đã ly hôn'], ['widowed', 'Góa'], ['separated', 'Ly thân']],
  has_children: [['no', 'Chưa có con'], ['yes_live', 'Có con, sống cùng'], ['yes_not_live', 'Có con, không sống cùng']],
  job_group: [['teacher', 'Giáo dục'], ['health', 'Y tế'], ['business', 'Kinh doanh / buôn bán'], ['office', 'Văn phòng / hành chính'],
    ['public', 'Công chức, viên chức'], ['armed', 'Lực lượng vũ trang'], ['engineer', 'Kỹ thuật / kỹ sư'], ['tech', 'Công nghệ thông tin'],
    ['finance', 'Tài chính / ngân hàng'], ['worker', 'Công nhân / sản xuất'], ['agri', 'Nông nghiệp'], ['freelance', 'Tự do / freelancer'],
    ['student', 'Sinh viên'], ['other', 'Khác']],
  income_tier: [['1', 'Dưới 5 triệu'], ['2', '5–10 triệu'], ['3', '10–15 triệu'], ['4', '15–20 triệu'], ['5', '20–30 triệu'],
    ['6', '30–50 triệu'], ['7', 'Trên 50 triệu'], ['na', 'Không muốn tiết lộ']],
  education_tier: [['1', 'THCS'], ['2', 'THPT'], ['3', 'Trung cấp / Cao đẳng'], ['4', 'Đại học'], ['5', 'Thạc sĩ trở lên']],
  traits: [['understanding', 'Thấu hiểu'], ['loyal', 'Chung thủy'], ['problem_solver', 'Biết giải quyết vấn đề'], ['sincere', 'Chân thành'],
    ['responsible', 'Trách nhiệm'], ['gentle', 'Hiền lành'], ['humor', 'Vui vẻ, hài hước'], ['hardworking', 'Chăm chỉ'],
    ['ambitious', 'Tham vọng, cầu tiến'], ['family', 'Yêu gia đình'], ['thrifty', 'Tiết kiệm'], ['good_looking', 'Chăm sóc ngoại hình / ưa nhìn'],
    ['sporty', 'Thích thể thao'], ['travel', 'Thích du lịch'], ['introvert', 'Hướng nội'], ['extrovert', 'Hướng ngoại']],
  religion: [['none', 'Không'], ['buddhism', 'Phật giáo'], ['catholic', 'Công giáo'], ['protestant', 'Tin Lành'], ['caodai', 'Cao Đài'],
    ['hoahao', 'Hòa Hảo'], ['other', 'Khác']],
  smoking: [['no', 'Không hút thuốc'], ['sometimes', 'Thỉnh thoảng'], ['yes', 'Có hút']],
  drinking: [['no', 'Không uống'], ['sometimes', 'Thỉnh thoảng'], ['yes', 'Thường xuyên']],
  relocate: [['yes', 'Sẵn sàng chuyển nơi ở'], ['maybe', 'Có thể cân nhắc'], ['no', 'Không chuyển']],
  want_kids: [['yes', 'Mong muốn có con'], ['maybe', 'Chưa chắc'], ['no', 'Không muốn có thêm con']],
  zodiac: [['aries', 'Bạch Dương'], ['taurus', 'Kim Ngưu'], ['gemini', 'Song Tử'], ['cancer', 'Cự Giải'], ['leo', 'Sư Tử'], ['virgo', 'Xử Nữ'],
    ['libra', 'Thiên Bình'], ['scorpio', 'Bọ Cạp'], ['sagittarius', 'Nhân Mã'], ['capricorn', 'Ma Kết'], ['aquarius', 'Bảo Bình'], ['pisces', 'Song Ngư']],
  chi: [['ty', 'Tý'], ['suu', 'Sửu'], ['dan', 'Dần'], ['mao', 'Mão'], ['thin', 'Thìn'], ['ti', 'Tỵ'], ['ngo', 'Ngọ'], ['mui', 'Mùi'], ['than', 'Thân'],
    ['dau', 'Dậu'], ['tuat', 'Tuất'], ['hoi', 'Hợi']],
  report_reason: [['fake', 'Hồ sơ giả'], ['rude', 'Lời lẽ không phù hợp'], ['scam', 'Lừa đảo, đòi tiền'], ['other', 'Khác']],
};
/** Mã tính cách cũ → mã mới (dữ liệu nhập trước 08/12/2026). */
const TRAIT_MIGRATE = { kind: 'gentle', calm: 'gentle', active: 'extrovert', honest: 'sincere', caring: 'understanding', simple: 'thrifty' };

function seedCatalogs_() {
  const rows = [];
  PROVINCE_NAMES.forEach((p, i) => rows.push(['province', 'P' + String(i + 1).padStart(2, '0'), p, '', i + 1]));
  Object.keys(CATALOG_DEFAULTS).forEach(cat => CATALOG_DEFAULTS[cat].forEach((x, i) => rows.push([cat, x[0], x[1], '', i + 1])));
  const sh = sheet_('Catalogs');
  sh.getRange(2, 1, rows.length, 5).setValues(rows);
  invalidate_('Catalogs');
}

/**
 * Cập nhật danh mục lên bản CLB chốt: thay các danh mục mặc định (giữ tỉnh, xã/phường tự thêm và danh mục admin tự tạo),
 * đổi mã tính cách cũ trong hồ sơ và tiêu chí, ghi bảng tỉnh giáp ranh nếu đang trống.
 */
function menuUpdateCatalogs() {
  withLock_(() => {
    const keep = rows_('Catalogs').filter(r => !CATALOG_DEFAULTS[r.catalog]).map(r => [r.catalog, r.code, r.label, r.parent_code, r.sort]);
    const rows = keep.slice();
    Object.keys(CATALOG_DEFAULTS).forEach(cat => CATALOG_DEFAULTS[cat].forEach((x, i) => rows.push([cat, x[0], x[1], '', i + 1])));
    const sh = sheet_('Catalogs');
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).clearContent();
    sh.getRange(2, 1, rows.length, 5).setValues(rows);
    invalidate_('Catalogs');
    const mapTraits = arr => Array.from(new Set(arr.map(v => TRAIT_MIGRATE[v] || v)));
    rows_('Profiles').forEach(p => {
      const t = parseJson_(p.traits, []);
      const n = mapTraits(t);
      if (JSON.stringify(n) !== JSON.stringify(t)) update_('Profiles', p, { traits: JSON.stringify(n) });
    });
    rows_('Criteria').forEach(r => {
      const c = parseJson_(r.criteria_json, {});
      if (c.traits && c.traits.values) {
        const n = mapTraits(c.traits.values);
        if (JSON.stringify(n) !== JSON.stringify(c.traits.values)) { c.traits.values = n; update_('Criteria', r, { criteria_json: JSON.stringify(c) }); }
      }
    });
    seedNeighbors_();
    SpreadsheetApp.flush();
  });
  CacheService.getScriptCache().remove('meta_catalogs');
  toast_('Đã cập nhật danh mục và bảng tỉnh giáp ranh.');
}
