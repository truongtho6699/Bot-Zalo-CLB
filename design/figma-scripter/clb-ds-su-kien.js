// =====================================================================
// Góc Kết Nối — Bổ sung giao diện SỰ KIỆN CLB vào Figma
// Chạy bằng plugin "Scripter" trong file "CLB Kết nối — Mini App V1.1".
// NÊN lưu phiên bản trước khi chạy: File > Save to version history.
//
// Script làm:
//   1. Trang "🧩 Components": tạo component "Event card" (5 trạng thái) và
//      "Tab bar 5" (thanh tab có mục Sự kiện, bản hội viên và bản khách).
//   2. Trang "Interface 1": thêm section "Sự kiện CLB" gồm 8 màn hình 390×844:
//      17 Sự kiện (hội viên) · 18 Chi tiết – đăng ký · 19 Chi tiết – đã đăng ký
//      20 Sự kiện (khách, chỉ thấy đã diễn ra) · 21 Nhìn lại sự kiện đã diễn ra
//      22 QT Danh sách sự kiện · 23 QT Tạo/sửa sự kiện · 24 QT Đăng ký & điểm danh
// Chạy lại được: component đã có thì dùng lại; section cũ "Sự kiện CLB" được xóa và vẽ lại.
// Màu gắn biến của hệ thống (tông san hô), chữ dùng text style Be Vietnam Pro.
// =====================================================================

const FONT = 'Be Vietnam Pro';
const W = 390, H = 844, M = 20;
const report = [];
const say = (m) => report.push(m);

// ---------- Nền tảng ----------
const VARS = {};
for (const v of await figma.variables.getLocalVariablesAsync()) VARS[v.name] = v;
const hasVar = (n) => !!VARS[n];
const paint = (n, fallback) => {
  const name = hasVar(n) ? n : fallback;
  if (!name || !hasVar(name)) throw new Error('Thiếu biến màu: ' + n);
  return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', VARS[name]);
};
const TS = {}; for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s.id;
const ES = {}; for (const s of await figma.getLocalEffectStylesAsync()) ES[s.name] = s.id;
const style = (...names) => { for (const n of names) if (TS[n]) return TS[n]; throw new Error('Thiếu text style: ' + names.join(' / ')); };
for (const st of ['Regular', 'Medium', 'SemiBold', 'Bold']) await figma.loadFontAsync({ family: FONT, style: st });

const page = figma.root.children.find(p => p.name === 'Interface 1');
const compPage = figma.root.children.find(p => p.name === '🧩 Components');
const foundPage = figma.root.children.find(p => p.name === '🎨 Foundations & Icons');
if (!page || !compPage) throw new Error('Không thấy trang "Interface 1" hoặc "🧩 Components"');
await page.loadAsync(); await compPage.loadAsync(); if (foundPage) await foundPage.loadAsync();

// ---------- Helper ----------
function frame(dir, name, opts = {}) {
  const f = figma.createFrame();
  f.name = name; f.layoutMode = dir;
  f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO';
  f.fills = opts.fill ? [paint(opts.fill)] : [];
  if (opts.gap !== undefined) f.itemSpacing = opts.gap;
  if (opts.pad !== undefined) { f.paddingLeft = f.paddingRight = f.paddingTop = f.paddingBottom = opts.pad; }
  if (opts.px !== undefined) { f.paddingLeft = f.paddingRight = opts.px; }
  if (opts.py !== undefined) { f.paddingTop = f.paddingBottom = opts.py; }
  if (opts.radius !== undefined) f.cornerRadius = opts.radius;
  if (opts.stroke) { f.strokes = [paint(opts.stroke)]; f.strokeWeight = 1; }
  if (opts.align) f.counterAxisAlignItems = opts.align;
  return f;
}
async function text(s, st, color, name) {
  const t = figma.createText();
  await t.setTextStyleIdAsync(Array.isArray(st) ? style(...st) : style(st));
  t.characters = s; t.fills = [paint(color, 'text/primary')]; t.name = name || s.slice(0, 30);
  return t;
}
const H1 = ['Heading/H1'], H2 = ['Heading/H2', 'Heading/H1'], H3 = ['Heading/H3', 'Heading/H2'];
const BL = ['Body/Large', 'Body/Medium'], BM = ['Body/Medium'], BMS = ['Body/Medium Strong', 'Body/Medium'];
const BS = ['Body/Small'], BSS = ['Body/Small Strong', 'Body/Small'], LS = ['Label/Small', 'Body/Small'], OV = ['Label/Overline', 'Label/Small'];
function fillW(n) { n.layoutSizingHorizontal = 'FILL'; return n; }
function wrap(t) { t.layoutSizingHorizontal = 'FILL'; t.textAutoResize = 'HEIGHT'; return t; }
function findSet(name) { return compPage.findOne(n => n.type === 'COMPONENT_SET' && n.name === name); }
function propKey(set, label) { return Object.keys(set.componentPropertyDefinitions).find(k => k === label || k.split('#')[0] === label); }
/** Instance từ component hệ thống; không có thì trả null để dùng bản tự vẽ. */
function inst(setName, variant, props) {
  const set = findSet(setName); if (!set) return null;
  const v = set.children.find(c => c.name === variant) || set.defaultVariant;
  if (!v) return null;
  const i = v.createInstance();
  if (props) {
    const p = {};
    for (const [label, val] of Object.entries(props)) { const k = propKey(set, label); if (k) p[k] = val; }
    try { i.setProperties(p); } catch (e) { /* bỏ qua thuộc tính không hợp lệ */ }
  }
  return i;
}
function iconComp(names) {
  if (!foundPage) return null;
  for (const n of names) { const c = foundPage.findOne(x => x.type === 'COMPONENT' && x.name === 'Icon/' + n); if (c) return c; }
  return null;
}
function icon(names, size, colorVar) {
  const c = iconComp(names);
  if (!c) { const e = figma.createEllipse(); e.resize(size * 0.7, size * 0.7); e.fills = []; e.strokes = [paint(colorVar)]; e.strokeWeight = 1.5; e.name = 'Icon'; return e; }
  const i = c.createInstance(); i.name = 'Icon'; i.resize(size, size);
  for (const n of i.findAll(x => 'strokes' in x && x.strokes.length)) n.strokes = [figma.variables.setBoundVariableForPaint(n.strokes[0], 'color', VARS[colorVar])];
  return i;
}
async function button(label, styleName = 'Primary', size = 'Large') {
  const b = inst('Button', `Style=${styleName}, Size=${size}, State=Default`, { Label: label });
  if (b) return b;
  const f = frame('HORIZONTAL', 'Button ' + label, { fill: styleName === 'Primary' ? 'bg/brand' : 'bg/brand-subtle', px: 16, py: 12, radius: 12 });
  f.primaryAxisAlignItems = 'CENTER';
  f.appendChild(await text(label, BMS, styleName === 'Primary' ? 'text/on-brand' : 'text/primary', 'Label'));
  return f;
}
async function badge(label, tone) {
  const b = inst('Badge', 'Tone=' + tone, { Label: label });
  if (b) return b;
  const f = frame('HORIZONTAL', 'Badge', { fill: 'bg/brand-subtle', px: 8, py: 2, radius: 999 });
  f.appendChild(await text(label, LS, 'text/primary', 'Label'));
  return f;
}
function photo(w, h, name) {
  const r = figma.createRectangle(); r.name = name || 'Ảnh'; r.resize(w, h);
  r.fills = [paint('bg/brand-subtle')]; r.cornerRadius = 12; return r;
}
const shadow = ES['Shadow/Card'];
const BRAND_TEXT = hasVar('text/brand') ? 'text/brand' : 'text/secondary';

// =====================================================================
// 1) Component "Event card" (5 trạng thái)
// =====================================================================
await figma.setCurrentPageAsync(compPage);
let eventSet = findSet('Event card');
if (!eventSet) {
  const kinds = [
    { s: 'Open', badge: ['Còn 18/30 chỗ', 'Brand'] },
    { s: 'Registered', badge: ['Đã đăng ký', 'Success'] },
    { s: 'Full', badge: ['Đã đủ chỗ', 'Warning'] },
    { s: 'Closed', badge: ['Đóng đăng ký', 'Neutral'] },
    { s: 'Past', badge: null },
  ];
  const comps = [];
  for (const k of kinds) {
    const c = figma.createComponent();
    c.name = 'Status=' + k.s; c.layoutMode = 'VERTICAL';
    c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'FIXED'; c.resize(350, 10);
    c.fills = [paint('bg/surface')]; c.cornerRadius = 16; c.clipsContent = true;
    c.strokes = [paint('border/default')]; c.strokeWeight = 1;
    if (shadow) c.effectStyleId = shadow;
    if (k.s === 'Past') { const p = photo(350, 160, 'Ảnh sự kiện'); p.cornerRadius = 0; c.appendChild(p); p.layoutSizingHorizontal = 'FILL'; }
    const body = frame('VERTICAL', 'Body', { gap: 6, pad: 16 }); c.appendChild(body); fillW(body);
    const row = frame('HORIZONTAL', 'Date row', { gap: 8, align: 'CENTER' }); body.appendChild(row); fillW(row);
    row.appendChild(icon(['calendar', 'event', 'clock'], 16, 'icon/brand'));
    row.appendChild(await text(k.s === 'Past' ? '19:00 · 16/11/2026' : '19:00 · Thứ Bảy 20/12/2026', BSS, BRAND_TEXT, 'Date'));
    const t = await text(k.s === 'Past' ? 'Picnic cuối thu Ba Vì' : 'Giao lưu cuối tuần – Cà phê kết nối', H3, 'text/primary', 'Title'); body.appendChild(t); wrap(t);
    const loc = frame('HORIZONTAL', 'Location', { gap: 8, align: 'CENTER' }); body.appendChild(loc);
    loc.appendChild(icon(['map-pin', 'location', 'pin'], 16, 'icon/brand'));
    loc.appendChild(await text(k.s === 'Past' ? 'Ba Vì, Hà Nội' : 'The Coffee House, Cầu Giấy, Hà Nội', BS, 'text/secondary', 'Location'));
    if (k.badge) body.appendChild(await badge(k.badge[0], k.badge[1]));
    else { const r = await text('Xem ảnh và nhìn lại sự kiện', BSS, 'text/secondary', 'Recap'); body.appendChild(r); }
    comps.push(c);
  }
  for (const c of comps) compPage.appendChild(c);
  eventSet = figma.combineAsVariants(comps, compPage);
  eventSet.name = 'Event card';
  let y = 0; for (const n of compPage.children) if (n !== eventSet) y = Math.max(y, n.y + n.height);
  eventSet.x = 0; eventSet.y = y + 120;
  let x = 24; for (const c of eventSet.children) { c.x = x; c.y = 24; x += 350 + 32; }
  eventSet.resize(x, 24 + Math.max(...eventSet.children.map(c => c.height)) + 24);
  eventSet.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }]; eventSet.cornerRadius = 16;
  say('Đã tạo component Event card (5 trạng thái)');
} else say('Event card đã có, dùng lại');

// =====================================================================
// 2) Component "Tab bar 5" (hội viên: 5 tab; khách: 3 tab)
// =====================================================================
let tabSet = findSet('Tab bar 5');
if (!tabSet) {
  const variants = [
    { name: 'Role=Member, Active=Events', tabs: [['Gợi ý', ['heart']], ['Lời mời', ['mail', 'inbox']], ['Kết nối', ['chat']], ['Sự kiện', ['calendar', 'event']], ['Tôi', ['user', 'person']]], active: 'Sự kiện' },
    { name: 'Role=Guest, Active=Events', tabs: [['Trang chủ', ['home']], ['Sự kiện', ['calendar', 'event']], ['Tôi', ['user', 'person']]], active: 'Sự kiện' },
    { name: 'Role=Staff, Active=Admin', tabs: [['Trang chủ', ['home']], ['Sự kiện', ['calendar', 'event']], ['Quản trị', ['settings', 'shield', 'admin']], ['Tôi', ['user', 'person']]], active: 'Quản trị' },
  ];
  const comps = [];
  for (const v of variants) {
    const c = figma.createComponent(); c.name = v.name; c.layoutMode = 'HORIZONTAL';
    c.primaryAxisSizingMode = 'FIXED'; c.counterAxisSizingMode = 'AUTO'; c.resize(W, 10);
    c.fills = [paint('bg/surface')]; c.strokes = [paint('border/default')]; c.strokeTopWeight = 1; c.strokeBottomWeight = 0; c.strokeLeftWeight = 0; c.strokeRightWeight = 0;
    c.paddingTop = 8; c.paddingBottom = 24; c.primaryAxisAlignItems = 'SPACE_BETWEEN'; c.paddingLeft = c.paddingRight = 12;
    for (const [label, ic] of v.tabs) {
      const on = label === v.active;
      const it = frame('VERTICAL', 'Tab ' + label, { gap: 4, align: 'CENTER' }); it.counterAxisAlignItems = 'CENTER';
      it.appendChild(icon(ic, 24, on ? 'icon/brand' : (hasVar('icon/secondary') ? 'icon/secondary' : 'text/tertiary')));
      it.appendChild(await text(label, on ? BSS : LS, on ? BRAND_TEXT : 'text/tertiary', 'Label'));
      c.appendChild(it); it.layoutGrow = 1;
    }
    comps.push(c);
  }
  for (const c of comps) compPage.appendChild(c);
  tabSet = figma.combineAsVariants(comps, compPage); tabSet.name = 'Tab bar 5';
  let y = 0; for (const n of compPage.children) if (n !== tabSet) y = Math.max(y, n.y + n.height);
  tabSet.x = 0; tabSet.y = y + 120;
  let yy = 24; for (const c of tabSet.children) { c.x = 24; c.y = yy; yy += c.height + 24; }
  tabSet.resize(W + 48, yy); tabSet.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }]; tabSet.cornerRadius = 16;
  say('Đã tạo component Tab bar 5 (hội viên, khách, quản trị)');
} else say('Tab bar 5 đã có, dùng lại');

// =====================================================================
// 3) Màn hình trên trang Interface 1
// =====================================================================
await figma.setCurrentPageAsync(page);
const old = page.findOne(n => n.type === 'SECTION' && n.name === 'Sự kiện CLB');
if (old) { old.remove(); say('Đã xóa section Sự kiện CLB cũ để vẽ lại'); }

let maxX = 0, minY = Infinity;
for (const n of page.children) { maxX = Math.max(maxX, n.x + n.width); minY = Math.min(minY, n.y); }
if (!isFinite(minY)) minY = 0;
const section = figma.createSection(); section.name = 'Sự kiện CLB';
section.x = maxX + 200; section.y = minY;

async function screen(name, title, opts = {}) {
  const s = figma.createFrame(); s.name = name; s.resize(W, H); s.clipsContent = true;
  s.fills = [paint('bg/canvas', 'bg/surface')]; s.layoutMode = 'VERTICAL'; s.primaryAxisSizingMode = 'FIXED'; s.counterAxisSizingMode = 'FIXED';
  // Thanh tiêu đề
  const bar = frame('HORIZONTAL', 'Nav bar', { fill: 'bg/surface', gap: 8, align: 'CENTER' });
  bar.paddingTop = 52; bar.paddingBottom = 12; bar.paddingLeft = bar.paddingRight = M;
  bar.strokes = [paint('border/default')]; bar.strokeBottomWeight = 1; bar.strokeTopWeight = 0; bar.strokeLeftWeight = 0; bar.strokeRightWeight = 0;
  if (opts.back) bar.appendChild(icon(['chevron-left', 'arrow-left', 'back'], 24, 'text/primary'));
  bar.appendChild(await text(title, H3, 'text/primary', 'Title'));
  s.appendChild(bar); fillW(bar);
  const body = frame('VERTICAL', 'Content', { gap: 12 }); body.paddingLeft = body.paddingRight = M; body.paddingTop = 16; body.paddingBottom = 16;
  s.appendChild(body); fillW(body); body.layoutGrow = 1;
  if (opts.tab) {
    const t = inst('Tab bar 5', opts.tab);
    if (t) { s.appendChild(t); t.layoutSizingHorizontal = 'FILL'; }
  }
  section.appendChild(s);
  return { s, body };
}
function eventCard(status, overrides) {
  const v = eventSet.children.find(c => c.name === 'Status=' + status) || eventSet.defaultVariant;
  const i = v.createInstance();
  if (overrides) for (const [node, val] of Object.entries(overrides)) {
    const t = i.findOne(n => n.type === 'TEXT' && n.name === node); if (t) t.characters = val;
  }
  return i;
}
async function sectionTitle(body, s) { const t = await text(s, OV, 'text/tertiary', 'Section title'); body.appendChild(t); return t; }
async function kv(parent, k, v) {
  const r = frame('HORIZONTAL', k, { gap: 12 }); parent.appendChild(r); fillW(r);
  const a = await text(k, BS, 'text/tertiary', 'Key'); a.resize(96, a.height); a.textAutoResize = 'HEIGHT'; r.appendChild(a);
  const b = await text(v, BMS, 'text/primary', 'Value'); r.appendChild(b); wrap(b);
}
async function card(parent, name) { const c = frame('VERTICAL', name, { fill: 'bg/surface', pad: 16, gap: 10, radius: 16, stroke: 'border/default' }); parent.appendChild(c); fillW(c); return c; }
async function alert(parent, msg) { const a = frame('HORIZONTAL', 'Alert', { fill: 'bg/brand-subtle', pad: 12, radius: 12 }); parent.appendChild(a); fillW(a); const t = await text(msg, BS, 'text/primary', 'Message'); a.appendChild(t); wrap(t); return a; }
async function field(parent, label, value, multi) {
  const f = frame('VERTICAL', 'Field ' + label, { gap: 6 }); parent.appendChild(f); fillW(f);
  f.appendChild(await text(label, BSS, 'text/secondary', 'Label'));
  const box = frame('HORIZONTAL', 'Input', { fill: 'bg/surface', px: 12, py: 12, radius: 10, stroke: 'border/default' }); f.appendChild(box); fillW(box);
  if (multi) { try { box.minHeight = 84; } catch (e) { /* bản Figma cũ */ } }
  const t = await text(value, BM, value.startsWith('VD') ? 'text/tertiary' : 'text/primary', 'Value'); box.appendChild(t); wrap(t);
  return f;
}
const fillAll = (body, nodes) => nodes.forEach(n => { body.appendChild(n); n.layoutSizingHorizontal = 'FILL'; });

// 17 · Sự kiện (hội viên)
{
  const { body } = await screen('17 · Sự kiện (hội viên)', 'Sự kiện CLB', { tab: 'Role=Member, Active=Events' });
  await sectionTitle(body, 'SẮP DIỄN RA');
  fillAll(body, [eventCard('Registered'), eventCard('Open', { Title: 'Workshop: Giao tiếp trong hẹn hò', Date: '09:00 · Chủ nhật 04/01/2027' })]);
  await sectionTitle(body, 'ĐÃ DIỄN RA');
  fillAll(body, [eventCard('Past')]);
}
// 18 · Chi tiết – chưa đăng ký
async function detail(name, registered) {
  const { body } = await screen(name, 'Sự kiện', { back: true });
  const p = photo(350, 180, 'Ảnh bìa'); body.appendChild(p); p.layoutSizingHorizontal = 'FILL';
  const t = await text('Giao lưu cuối tuần – Cà phê kết nối', H2, 'text/primary', 'Title'); body.appendChild(t); wrap(t);
  const c = await card(body, 'Thông tin');
  await kv(c, 'Thời gian', '19:00 – 21:30 · Thứ Bảy 20/12/2026');
  await kv(c, 'Địa điểm', 'The Coffee House, 22 Trần Thái Tông, Cầu Giấy');
  await kv(c, 'Số chỗ', registered ? '13/30 · còn 17 chỗ' : '12/30 · còn 18 chỗ');
  await kv(c, 'Hạn đăng ký', '18:00 · 19/12/2026');
  const d = await card(body, 'Mô tả');
  const dt = await text('Buổi giao lưu nhẹ nhàng cho hội viên còn hạn: giới thiệu bản thân, trò chơi làm quen theo nhóm 6 người. Trang phục lịch sự. CLB nhắc qua Zalo trước 1 ngày.', BM, 'text/secondary', 'Body'); d.appendChild(dt); wrap(dt);
  if (registered) {
    await alert(body, 'Bạn đã đăng ký. CLB sẽ nhắc qua Zalo trước 1 ngày.');
    const b = await button('Hủy đăng ký', 'Secondary'); body.appendChild(b); b.layoutSizingHorizontal = 'FILL';
  } else {
    const b = await button('Đăng ký tham gia', 'Primary'); body.appendChild(b); b.layoutSizingHorizontal = 'FILL';
  }
}
await detail('18 · Chi tiết sự kiện – đăng ký', false);
await detail('19 · Chi tiết sự kiện – đã đăng ký', true);

// 20 · Sự kiện (khách)
{
  const { body } = await screen('20 · Sự kiện (khách)', 'Sự kiện CLB', { tab: 'Role=Guest, Active=Events' });
  await alert(body, 'Sự kiện sắp tới chỉ dành cho hội viên. Đăng ký tham gia CLB để được mời.');
  const b = await button('Đăng ký tham gia CLB', 'Primary', 'Medium'); body.appendChild(b); b.layoutSizingHorizontal = 'FILL';
  await sectionTitle(body, 'ĐÃ DIỄN RA');
  fillAll(body, [eventCard('Past'), eventCard('Past', { Title: 'Tiệc tất niên 2025', Date: '18:30 · 20/12/2025', Location: 'Hà Đông, Hà Nội' })]);
}
// 21 · Nhìn lại
{
  const { body } = await screen('21 · Nhìn lại sự kiện', 'Sự kiện', { back: true });
  const t = await text('Picnic cuối thu Ba Vì', H2, 'text/primary', 'Title'); body.appendChild(t); wrap(t);
  body.appendChild(await text('16/11/2026 · Ba Vì, Hà Nội · 42 hội viên tham gia', BS, 'text/secondary', 'Meta'));
  const c = await card(body, 'Nhìn lại');
  const r = await text('Một ngày cắm trại vui vẻ với trò chơi đồng đội, nướng BBQ và chia sẻ câu chuyện. Đã có 6 cặp kết nối sau buổi picnic. Cảm ơn mọi người!', BM, 'text/secondary', 'Recap'); c.appendChild(r); wrap(r);
  const g = frame('HORIZONTAL', 'Ảnh', { gap: 8 }); g.layoutWrap = 'WRAP'; g.counterAxisSpacing = 8; body.appendChild(g); fillW(g);
  for (let i = 0; i < 4; i++) g.appendChild(photo(171, 128, 'Ảnh ' + (i + 1)));
  body.appendChild(await text('Ảnh chỉ đăng khi người trong ảnh đồng ý.', LS, 'text/tertiary', 'Note'));
}
// 22 · QT danh sách
{
  const { body } = await screen('22 · QT · Sự kiện', 'Quản lý sự kiện', { back: true });
  const b = await button('Tạo sự kiện', 'Primary', 'Medium'); body.appendChild(b); b.layoutSizingHorizontal = 'FILL';
  await sectionTitle(body, 'SẮP DIỄN RA (KỂ CẢ NHÁP)');
  const draft = eventCard('Closed', { Title: 'Hẹn hò tốc độ tháng 1 (nháp)', Date: '19:00 · 17/01/2027' });
  fillAll(body, [eventCard('Open'), draft]);
  try { const bd = draft.findOne(n => n.type === 'INSTANCE' && /Badge/i.test(n.name)); const lbl = bd && bd.findOne(n => n.type === 'TEXT'); if (lbl) lbl.characters = 'Nháp – chỉ QT thấy'; } catch (e) { /* bỏ qua */ }
  await sectionTitle(body, 'ĐÃ DIỄN RA');
  fillAll(body, [eventCard('Past')]);
}
// 23 · QT tạo/sửa
{
  const { body } = await screen('23 · QT · Tạo / sửa sự kiện', 'Tạo sự kiện', { back: true });
  await field(body, 'Tên sự kiện *', 'Giao lưu cuối tuần – Cà phê kết nối');
  const two = frame('HORIZONTAL', 'Thời gian', { gap: 10 }); body.appendChild(two); fillW(two);
  const a = await field(two, 'Bắt đầu *', '20/12/2026 19:00'); a.layoutGrow = 1;
  const b = await field(two, 'Kết thúc', '20/12/2026 21:30'); b.layoutGrow = 1;
  await field(body, 'Địa điểm *', 'The Coffee House, Cầu Giấy');
  const three = frame('HORIZONTAL', 'Chỗ & hạn', { gap: 10 }); body.appendChild(three); fillW(three);
  const c1 = await field(three, 'Số chỗ', '30'); c1.layoutGrow = 1;
  const c2 = await field(three, 'Hạn đăng ký', '19/12 18:00'); c2.layoutGrow = 1;
  await field(body, 'Trạng thái', 'Mở đăng ký (báo hội viên qua Zalo)');
  await field(body, 'Mô tả', 'VD Buổi giao lưu nhẹ nhàng…', true);
  const btn = await button('Lưu', 'Primary'); body.appendChild(btn); btn.layoutSizingHorizontal = 'FILL';
}
// 24 · QT đăng ký & điểm danh
{
  const { body } = await screen('24 · QT · Đăng ký & điểm danh', 'Người đăng ký (13)', { back: true });
  const c = await card(body, 'Danh sách');
  const people = [['#1028', 'Nguyễn Thị Lan', '0912 *** 345', true], ['#2045', 'Trần Văn Minh', '0903 *** 118', true], ['#3310', 'Lê Thu Hà', '0987 *** 552', false], ['#1544', 'Phạm Quốc Huy', '0868 *** 901', false]];
  for (const [code, name, phone, here] of people) {
    const r = frame('HORIZONTAL', 'Row ' + code, { gap: 12, align: 'CENTER', py: 8 }); c.appendChild(r); fillW(r);
    const info = frame('VERTICAL', 'Info', { gap: 2 }); r.appendChild(info); info.layoutGrow = 1;
    info.appendChild(await text(code + ' · ' + name, BMS, 'text/primary', 'Name'));
    info.appendChild(await text(phone + ' · đã đăng ký', LS, 'text/tertiary', 'Meta'));
    const box = figma.createRectangle(); box.name = here ? 'Checkbox on' : 'Checkbox off'; box.resize(22, 22); box.cornerRadius = 6;
    box.fills = here ? [paint('bg/brand')] : []; box.strokes = [paint(here ? 'bg/brand' : 'border/default')]; box.strokeWeight = 1.5;
    r.appendChild(box); r.appendChild(await text('Có mặt', LS, 'text/secondary', 'Label'));
  }
  const danger = await button('Hủy sự kiện', inst('Button', 'Style=Danger, Size=Large, State=Default') ? 'Danger' : 'Secondary');
  body.appendChild(danger); danger.layoutSizingHorizontal = 'FILL';
}

// Sắp xếp màn hình trong section: 4 cột
const screens = section.children.filter(n => n.type === 'FRAME');
screens.forEach((s, i) => { s.x = 80 + (i % 4) * (W + 80); s.y = 120 + Math.floor(i / 4) * (H + 120); });
section.resizeWithoutConstraints(80 + 4 * (W + 80), 120 + Math.ceil(screens.length / 4) * (H + 120));
figma.viewport.scrollAndZoomIntoView([section]);
say('Đã vẽ ' + screens.length + ' màn hình trong section "Sự kiện CLB" trên trang Interface 1');
print(report.join('\n'));
