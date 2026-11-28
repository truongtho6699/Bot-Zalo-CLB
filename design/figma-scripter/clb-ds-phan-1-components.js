// =====================================================================
// CLB Kết nối — Design System v1 — PHẦN 1: hoàn thiện Components
// Chạy bằng plugin "Scripter" trong file Figma "CLB Kết nối — Mini App V1.1".
// Script an toàn khi chạy lại: phần nào đã có thì bỏ qua.
// v1.1 (28/11/2026): sửa lỗi "Grouped nodes must be in the same page as the parent".
// Tạo mới: Profile card (5 biến thể), Photo uploader, Empty state (3), Dialog (2)
// Sửa: chữ mặc định của Quota tile và Toast.
// =====================================================================

const FONT = 'Be Vietnam Pro';
const report = [];
const say = (m) => { report.push(m); };

// ---------- Nạp nền tảng ----------
const allVars = await figma.variables.getLocalVariablesAsync();
const VARS = {};
for (const v of allVars) VARS[v.name] = v;
const need = (n) => { if (!VARS[n]) throw new Error('Thiếu biến: ' + n); return VARS[n]; };
const paint = (n) => figma.variables.setBoundVariableForPaint(
  { type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', need(n));

const TS = {}; for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s.id;
const ES = {}; for (const s of await figma.getLocalEffectStylesAsync()) ES[s.name] = s.id;
const needTS = (n) => { if (!TS[n]) throw new Error('Thiếu text style: ' + n); return TS[n]; };
const needES = (n) => { if (!ES[n]) throw new Error('Thiếu effect style: ' + n); return ES[n]; };
for (const st of ['Regular', 'Medium', 'SemiBold', 'Bold']) await figma.loadFontAsync({ family: FONT, style: st });

const compPage = figma.root.children.find(p => p.name === '🧩 Components');
const foundPage = figma.root.children.find(p => p.name === '🎨 Foundations & Icons');
if (!compPage || !foundPage) throw new Error('Không thấy trang "🧩 Components" hoặc "🎨 Foundations & Icons".');
await compPage.loadAsync();
await foundPage.loadAsync();
// Mọi node mới được tạo trên trang hiện tại, nên chuyển sang trang Components trước.
await figma.setCurrentPageAsync(compPage);

// Gom biến thể: đưa từng component về trang Components rồi mới combine.
function combine(comps) {
  for (const c of comps) if (c.parent !== compPage) compPage.appendChild(c);
  return figma.combineAsVariants(comps, compPage);
}

// ---------- Helper ----------
function frame(dir, name) {
  const f = figma.createFrame();
  f.name = name; f.layoutMode = dir;
  f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO';
  f.fills = []; return f;
}
function comp(dir, name) {
  const c = figma.createComponent();
  c.name = name; c.layoutMode = dir;
  c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'AUTO';
  c.fills = []; return c;
}
function fixWidth(n, w) {
  n.resize(w, Math.max(n.height, 1));
  if (n.layoutMode === 'VERTICAL') { n.counterAxisSizingMode = 'FIXED'; n.primaryAxisSizingMode = 'AUTO'; }
  else { n.primaryAxisSizingMode = 'FIXED'; n.counterAxisSizingMode = 'AUTO'; }
}
const rad = (n, name) => { for (const k of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) n.setBoundVariable(k, need(name)); };
const padX = (n, name) => { n.setBoundVariable('paddingLeft', need(name)); n.setBoundVariable('paddingRight', need(name)); };
const padY = (n, name) => { n.setBoundVariable('paddingTop', need(name)); n.setBoundVariable('paddingBottom', need(name)); };
const gap = (n, name) => n.setBoundVariable('itemSpacing', need(name));
async function text(s, style, color, name) {
  const t = figma.createText();
  await t.setTextStyleIdAsync(needTS(style));
  t.characters = s; t.fills = [paint(color)]; t.name = name || s.slice(0, 30);
  return t;
}
function fillW(n) { n.layoutSizingHorizontal = 'FILL'; }
function wrapText(t) { t.layoutSizingHorizontal = 'FILL'; t.textAutoResize = 'HEIGHT'; }

function findSet(name) {
  const s = compPage.findOne(n => n.type === 'COMPONENT_SET' && n.name === name);
  if (!s) throw new Error('Không tìm thấy component "' + name + '" trên trang Components.');
  return s;
}
function propKey(set, label) {
  return Object.keys(set.componentPropertyDefinitions).find(k => k === label || k.split('#')[0] === label);
}
function inst(setName, variant, props) {
  const set = findSet(setName);
  const v = set.children.find(c => c.name === variant);
  if (!v) throw new Error('Không có biến thể "' + variant + '" trong ' + setName);
  const i = v.createInstance();
  if (props) {
    const p = {};
    for (const [label, val] of Object.entries(props)) {
      const k = propKey(set, label);
      if (!k) throw new Error('Không có thuộc tính "' + label + '" trong ' + setName);
      p[k] = val;
    }
    i.setProperties(p);
  }
  return i;
}
function iconComp(name) {
  const c = foundPage.findOne(n => n.type === 'COMPONENT' && n.name === 'Icon/' + name);
  if (!c) throw new Error('Không thấy icon "Icon/' + name + '"');
  return c;
}
function icon(name, size, colorVar) {
  const i = iconComp(name).createInstance();
  i.name = 'Icon'; i.resize(size, size);
  for (const n of i.findAll(x => 'strokes' in x && x.strokes.length)) {
    n.strokes = [figma.variables.setBoundVariableForPaint(n.strokes[0], 'color', need(colorVar))];
  }
  return i;
}
function nextY() {
  let y = 0;
  for (const n of compPage.children) y = Math.max(y, n.y + n.height);
  return y + 80;
}
function layoutSet(set, cols, colW) {
  const kids = [...set.children];
  let y = 24, rowH = 0;
  kids.forEach((c, i) => {
    const col = i % cols;
    if (col === 0 && i > 0) { y += rowH + 32; rowH = 0; }
    c.x = 24 + col * colW; c.y = y;
    rowH = Math.max(rowH, c.height);
  });
  set.resize(24 + cols * colW, y + rowH + 24);
  set.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  set.cornerRadius = 16;
}
function exists(name) {
  return !!compPage.findOne(n => (n.type === 'COMPONENT_SET' || n.type === 'COMPONENT') && n.name === name);
}

// =====================================================================
// 1) Sửa chữ mặc định của Quota tile và Toast
// =====================================================================
async function restoreTexts(setName, map) {
  const set = findSet(setName);
  const textKeys = Object.keys(set.componentPropertyDefinitions)
    .filter(k => set.componentPropertyDefinitions[k].type === 'TEXT');
  for (const c of set.children) {
    const vals = map[c.name]; if (!vals) continue;
    for (const [nodeName, val] of Object.entries(vals)) {
      const t = c.findOne(n => n.type === 'TEXT' && n.name === nodeName);
      if (!t) continue;
      t.componentPropertyReferences = {};
      await figma.loadFontAsync(t.fontName);
      t.characters = val;
    }
  }
  for (const k of textKeys) set.deleteComponentProperty(k);
  say('Đã sửa chữ mặc định: ' + setName);
}
await restoreTexts('Quota tile', {
  'Tone=Brand': { Value: '3/5', Caption: 'Lời mời còn hôm nay' },
  'Tone=Neutral': { Value: '4/5', Caption: 'Kết nối còn lại' },
  'Tone=Exhausted': { Value: '0/5', Caption: 'Đã hết lượt kết nối' },
});
await restoreTexts('Toast', {
  'Tone=Success': { Message: 'Đã gửi lời mời đến #2045' },
  'Tone=Error': { Message: 'Bạn đã dùng hết 5 lời mời hôm nay' },
});

// =====================================================================
// 2) Profile card — 5 biến thể
// =====================================================================
if (!exists('Profile card')) {
  const cardShadow = needES('Shadow/Card');
  const types = [
    { name: 'Suggestion', photo: 'Blurred', code: '#2045', meta: '29 tuổi · Thanh Hóa' },
    { name: 'Invitation received', photo: 'Blurred', code: '#1028', meta: '32 tuổi · Ninh Bình' },
    { name: 'Invitation sent', photo: 'Blurred', code: '#3310', meta: '30 tuổi · Hà Nội' },
    { name: 'Connected', photo: 'Clear', code: '#1028', meta: '32 tuổi · Ninh Bình' },
    { name: 'Review', photo: 'Clear', code: '#3072', meta: '31 tuổi · Hà Nội' },
  ];
  const comps = [];
  for (const t of types) {
    const c = comp('VERTICAL', 'Type=' + t.name);
    fixWidth(c, 350);
    c.fills = [paint('bg/surface')];
    c.strokes = [paint('border/default')]; c.strokeWeight = 1; c.strokeAlign = 'INSIDE';
    rad(c, 'radius/lg'); padX(c, 'space/lg'); padY(c, 'space/lg'); gap(c, 'space/md');
    await c.setEffectStyleIdAsync(cardShadow);

    // Hàng ảnh + thông tin
    const row = frame('HORIZONTAL', 'Person'); gap(row, 'space/md');
    row.counterAxisAlignItems = 'CENTER';
    c.appendChild(row); fillW(row);
    row.appendChild(inst('Photo', `Type=${t.photo}, Size=Thumb`));
    const info = frame('VERTICAL', 'Info'); gap(info, 'space/xs');
    row.appendChild(info); fillW(info);
    info.appendChild(await text(t.code, 'Heading/H3', 'text/primary', 'Code'));
    info.appendChild(await text(t.meta, 'Body/Small', 'text/secondary', 'Meta'));
    if (t.name === 'Suggestion') info.appendChild(inst('Match score', 'Level=High'));
    if (t.name === 'Invitation received') info.appendChild(inst('Badge', 'Tone=Info', { Label: 'Còn 4 ngày' }));
    if (t.name === 'Invitation sent') info.appendChild(inst('Badge', 'Tone=Warning', { Label: 'Đang chờ trả lời' }));
    if (t.name === 'Connected') info.appendChild(inst('Badge', 'Tone=Brand', { Label: 'Đã kết nối' }));
    if (t.name === 'Review') info.appendChild(inst('Badge', 'Tone=Warning', { Label: 'Chờ duyệt' }));

    // Lời nhắn (lời mời đến)
    if (t.name === 'Invitation received') {
      const msg = frame('HORIZONTAL', 'Message');
      msg.fills = [paint('bg/surface-muted')]; rad(msg, 'radius/md');
      padX(msg, 'space/md'); padY(msg, 'space/sm');
      c.appendChild(msg); fillW(msg);
      const m = await text('“Chào bạn, rất vui được làm quen!”', 'Body/Small', 'text/primary', 'Message text');
      msg.appendChild(m); wrapText(m);
    }
    if (t.name === 'Invitation sent') {
      const n = await text('Lời mời tự hết hạn sau 4 ngày nếu chưa được trả lời.', 'Body/Small', 'text/tertiary', 'Note');
      c.appendChild(n); wrapText(n);
    }

    // Hành động
    const act = frame('HORIZONTAL', 'Actions'); gap(act, 'space/sm');
    c.appendChild(act); fillW(act);
    const addBtn = (style, label) => {
      const b = inst('Button', `Style=${style}, Size=Medium, State=Default`, { Label: label });
      act.appendChild(b); fillW(b); return b;
    };
    if (t.name === 'Suggestion') addBtn('Primary', 'Gửi lời mời');
    if (t.name === 'Invitation received') { addBtn('Outline', 'Từ chối'); addBtn('Primary', 'Đồng ý'); }
    if (t.name === 'Invitation sent') act.visible = false;
    if (t.name === 'Connected') {
      addBtn('Secondary', 'Xem hồ sơ');
      const ib = inst('Icon button', 'Style=Tonal, Size=Medium', { Icon: iconComp('chat').id });
      act.appendChild(ib);
    }
    if (t.name === 'Review') { addBtn('Outline', 'Yêu cầu sửa'); addBtn('Primary', 'Duyệt'); }
    comps.push(c);
  }
  const set = combine(comps);
  set.name = 'Profile card';
  layoutSet(set, 3, 390);
  const kCode = set.addComponentProperty('Code', 'TEXT', '#2045');
  const kMeta = set.addComponentProperty('Meta', 'TEXT', '29 tuổi · Thanh Hóa');
  for (const c of set.children) {
    c.findOne(n => n.name === 'Code').componentPropertyReferences = { characters: kCode };
    c.findOne(n => n.name === 'Meta').componentPropertyReferences = { characters: kMeta };
  }
  set.description = 'Thẻ hồ sơ rút gọn. Suggestion: thẻ gợi ý (ảnh mờ + % phù hợp). Invitation received: lời mời đến, có lời nhắn và Đồng ý/Từ chối. Invitation sent: lời mời đã gửi đang chờ. Connected: đã kết nối (ảnh rõ, xem hồ sơ, nhắn Zalo). Review: hàng chờ duyệt cho CTV/admin. Trước khi kết nối chỉ hiện mã hồ sơ, tuổi, tỉnh.';
  set.x = 0; set.y = nextY();
  say('Đã tạo Profile card (5 biến thể)');
} else say('Bỏ qua Profile card (đã có)');

// =====================================================================
// 3) Photo uploader
// =====================================================================
if (!exists('Photo uploader')) {
  const c = comp('VERTICAL', 'Photo uploader');
  fixWidth(c, 350); gap(c, 'space/sm');
  c.appendChild(await text('Ảnh hồ sơ (1–5 ảnh)', 'Body/Small Strong', 'text/primary', 'Label'));
  const row = frame('HORIZONTAL', 'Slots'); row.itemSpacing = 8;
  c.appendChild(row); fillW(row);
  for (let i = 0; i < 5; i++) {
    const slot = frame('VERTICAL', i === 0 ? 'Slot main' : 'Slot ' + (i + 1));
    slot.fills = []; slot.clipsContent = false;
    row.appendChild(slot);
    const p = inst('Photo', i === 0 ? 'Type=Clear, Size=Thumb' : 'Type=Empty, Size=Thumb');
    p.resize(62, 76);
    slot.appendChild(p);
    if (i === 0) {
      const b = inst('Badge', 'Tone=Brand', { Label: 'Ảnh chính' });
      slot.appendChild(b); b.layoutPositioning = 'ABSOLUTE'; b.x = 2; b.y = 52;
    }
  }
  const h = await text('Ảnh chính phải thấy rõ mặt. Người chưa kết nối chỉ thấy bản làm mờ của ảnh chính.', 'Body/Small', 'text/secondary', 'Helper');
  c.appendChild(h); wrapText(h);
  c.description = 'Khu vực tải ảnh trong bước 2 của form hồ sơ. Ô đầu là ảnh chính (bắt buộc, thấy rõ mặt); kéo để đổi thứ tự.';
  c.x = 0; c.y = nextY();
  say('Đã tạo Photo uploader');
} else say('Bỏ qua Photo uploader (đã có)');

// =====================================================================
// 4) Empty state — 3 biến thể
// =====================================================================
if (!exists('Empty state')) {
  const items = [
    { name: 'No suggestions', ic: 'sparkle', title: 'Chưa có gợi ý phù hợp', desc: 'Thử nới rộng độ tuổi hoặc khu vực trong tiêu chí để thấy thêm hồ sơ.', btn: 'Chỉnh tiêu chí' },
    { name: 'No invitations', ic: 'mail', title: 'Chưa có lời mời nào', desc: 'Khi có người gửi lời mời, bạn sẽ thấy ở đây và nhận thông báo qua Zalo.', btn: 'Xem gợi ý' },
    { name: 'Limit reached', ic: 'lock', title: 'Bạn đã dùng hết 5/5 lượt kết nối', desc: 'Bạn vẫn xem được các kết nối cũ. Gia hạn gói không làm mới lượt kết nối.', btn: 'Xem kết nối của tôi' },
  ];
  const comps = [];
  for (const it of items) {
    const c = comp('VERTICAL', 'Type=' + it.name);
    fixWidth(c, 350);
    c.counterAxisAlignItems = 'CENTER';
    padX(c, 'space/2xl'); padY(c, 'space/3xl'); gap(c, 'space/md');
    const circle = frame('HORIZONTAL', 'Icon circle');
    circle.resize(64, 64); circle.primaryAxisSizingMode = 'FIXED'; circle.counterAxisSizingMode = 'FIXED';
    circle.primaryAxisAlignItems = 'CENTER'; circle.counterAxisAlignItems = 'CENTER';
    circle.fills = [paint('bg/brand-subtle')]; rad(circle, 'radius/full');
    circle.appendChild(icon(it.ic, 28, 'icon/brand'));
    c.appendChild(circle);
    const t = await text(it.title, 'Heading/H3', 'text/primary', 'Title');
    t.textAlignHorizontal = 'CENTER'; c.appendChild(t); wrapText(t);
    const d = await text(it.desc, 'Body/Medium', 'text/secondary', 'Description');
    d.textAlignHorizontal = 'CENTER'; c.appendChild(d); wrapText(d);
    c.appendChild(inst('Button', 'Style=Secondary, Size=Medium, State=Default', { Label: it.btn }));
    comps.push(c);
  }
  const set = combine(comps);
  set.name = 'Empty state';
  layoutSet(set, 3, 390);
  set.description = 'Trạng thái rỗng: không có gợi ý, chưa có lời mời, đã hết 5/5 lượt kết nối. Luôn kèm một hành động tiếp theo.';
  set.x = 0; set.y = nextY();
  say('Đã tạo Empty state (3 biến thể)');
} else say('Bỏ qua Empty state (đã có)');

// =====================================================================
// 5) Dialog — Confirm / Danger
// =====================================================================
if (!exists('Dialog')) {
  const items = [
    { name: 'Confirm', title: 'Đồng ý kết nối với #1028?', body: 'Hai bên sẽ xem được hồ sơ đầy đủ và số Zalo của nhau. Bạn còn 4/5 lượt kết nối.', main: ['Primary', 'Đồng ý kết nối'] },
    { name: 'Danger', title: 'Hủy kết nối với #1028?', body: 'Hồ sơ đầy đủ sẽ bị khóa lại với cả hai bên. Lượt kết nối đã dùng không được trả lại.', main: ['Danger', 'Hủy kết nối'] },
  ];
  const comps = [];
  for (const it of items) {
    const c = comp('VERTICAL', 'Type=' + it.name);
    fixWidth(c, 342);
    c.fills = [paint('bg/surface')]; rad(c, 'radius/xl');
    padX(c, 'space/2xl'); padY(c, 'space/2xl'); gap(c, 'space/md');
    await c.setEffectStyleIdAsync(needES('Shadow/Overlay'));
    const t = await text(it.title, 'Heading/H3', 'text/primary', 'Title'); c.appendChild(t); wrapText(t);
    const b = await text(it.body, 'Body/Medium', 'text/secondary', 'Body'); c.appendChild(b); wrapText(b);
    const acts = frame('VERTICAL', 'Actions'); gap(acts, 'space/sm'); acts.paddingTop = 8;
    c.appendChild(acts); fillW(acts);
    const m = inst('Button', `Style=${it.main[0]}, Size=Large, State=Default`, { Label: it.main[1] });
    acts.appendChild(m); fillW(m);
    const g = inst('Button', 'Style=Ghost, Size=Large, State=Default', { Label: 'Để sau' });
    acts.appendChild(g); fillW(g);
    comps.push(c);
  }
  const set = combine(comps);
  set.name = 'Dialog';
  layoutSet(set, 2, 380);
  set.description = 'Hộp thoại xác nhận, đặt giữa màn hình trên lớp nền bg/scrim. Confirm cho hành động dùng lượt (đồng ý kết nối, gửi lời mời). Danger cho hành động không hoàn tác (hủy kết nối, chặn, xóa tài khoản).';
  set.x = 0; set.y = nextY();
  say('Đã tạo Dialog (2 biến thể)');
} else say('Bỏ qua Dialog (đã có)');

await figma.setCurrentPageAsync(compPage);
const msg = 'PHẦN 1 XONG:\n' + report.join('\n');
if (typeof print === 'function') print(msg);
figma.notify('CLB DS – Phần 1 xong (' + report.length + ' bước)');
