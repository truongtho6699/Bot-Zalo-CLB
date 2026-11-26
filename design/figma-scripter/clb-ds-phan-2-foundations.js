// =====================================================================
// CLB Kết nối — Design System v1 — PHẦN 2: trang tài liệu Foundations
// Chạy bằng plugin "Scripter" SAU khi chạy xong Phần 1.
// Tạo khung "DS / Foundations" trên trang "🎨 Foundations & Icons":
// bìa, bảng màu theo chức năng, màu gốc, kiểu chữ, khoảng cách, bo góc, đổ bóng.
// Các ô màu gắn trực tiếp vào biến, nên khi đổi màu thương hiệu, tài liệu tự cập nhật.
// =====================================================================

const FONT = 'Be Vietnam Pro';
const page = figma.root.children.find(p => p.name === '🎨 Foundations & Icons');
if (!page) throw new Error('Không thấy trang "🎨 Foundations & Icons"');
await page.loadAsync();
if (page.findOne(n => n.type === 'FRAME' && n.name === 'DS / Foundations')) {
  figma.notify('Đã có khung "DS / Foundations" – xóa khung cũ nếu muốn tạo lại.');
  throw new Error('Khung "DS / Foundations" đã tồn tại.');
}

const allVars = await figma.variables.getLocalVariablesAsync();
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const VARS = {}; for (const v of allVars) VARS[v.name] = v;
const need = (n) => { if (!VARS[n]) throw new Error('Thiếu biến: ' + n); return VARS[n]; };
const paint = (n) => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', need(n));
const textStyles = await figma.getLocalTextStylesAsync();
const effectStyles = await figma.getLocalEffectStylesAsync();
const TS = {}; for (const s of textStyles) TS[s.name] = s.id;
for (const st of ['Regular', 'Medium', 'SemiBold', 'Bold']) await figma.loadFontAsync({ family: FONT, style: st });

function frame(dir, name) { const f = figma.createFrame(); f.name = name; f.layoutMode = dir; f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO'; f.fills = []; return f; }
function fixWidth(n, w) { n.resize(w, Math.max(n.height, 1)); if (n.layoutMode === 'VERTICAL') { n.counterAxisSizingMode = 'FIXED'; n.primaryAxisSizingMode = 'AUTO'; } else { n.primaryAxisSizingMode = 'FIXED'; n.counterAxisSizingMode = 'AUTO'; } }
async function text(s, style, color, name) { const t = figma.createText(); await t.setTextStyleIdAsync(TS[style]); t.characters = s; t.fills = [paint(color)]; t.name = name || s.slice(0, 30); return t; }
function wrapText(t) { t.layoutSizingHorizontal = 'FILL'; t.textAutoResize = 'HEIGHT'; }
const rgbHex = (c) => { const h = (x) => Math.round(x * 255).toString(16).padStart(2, '0').toUpperCase(); return '#' + h(c.r) + h(c.g) + h(c.b) + (c.a !== undefined && c.a < 1 ? ' · ' + Math.round(c.a * 100) + '%' : ''); };
async function resolve(v) {
  let val = v.valuesByMode[Object.keys(v.valuesByMode)[0]]; let alias = null;
  while (val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS') {
    const t = await figma.variables.getVariableByIdAsync(val.id); if (!alias) alias = t.name;
    val = t.valuesByMode[Object.keys(t.valuesByMode)[0]];
  }
  return { val, alias };
}

const W = 1600;
const root = frame('VERTICAL', 'DS / Foundations');
fixWidth(root, W); root.itemSpacing = 64; root.paddingLeft = 64; root.paddingRight = 64; root.paddingTop = 64; root.paddingBottom = 96;
root.fills = [paint('bg/canvas')]; root.cornerRadius = 24;
page.appendChild(root); root.x = 0; root.y = 0;
const inner = W - 128;

async function section(title, desc) {
  const s = frame('VERTICAL', 'Section / ' + title); s.itemSpacing = 24;
  root.appendChild(s); s.layoutSizingHorizontal = 'FILL';
  const head = frame('VERTICAL', 'Heading'); head.itemSpacing = 8; s.appendChild(head); head.layoutSizingHorizontal = 'FILL';
  head.appendChild(await text(title, 'Heading/H1', 'text/primary', 'Title'));
  if (desc) { const d = await text(desc, 'Body/Large', 'text/secondary', 'Description'); head.appendChild(d); wrapText(d); }
  return s;
}
function wrapRow(parent, name, gapPx) {
  const r = frame('HORIZONTAL', name); r.layoutWrap = 'WRAP'; r.itemSpacing = gapPx; r.counterAxisSpacing = gapPx;
  parent.appendChild(r); r.layoutSizingHorizontal = 'FILL'; r.primaryAxisSizingMode = 'FIXED';
  return r;
}

// ---------- Bìa ----------
{
  const cover = frame('VERTICAL', 'Cover'); cover.itemSpacing = 16; cover.paddingLeft = 56; cover.paddingRight = 56; cover.paddingTop = 64; cover.paddingBottom = 64;
  cover.fills = [paint('bg/brand')]; cover.cornerRadius = 24;
  root.appendChild(cover); cover.layoutSizingHorizontal = 'FILL';
  cover.appendChild(await text('ZALO MINI APP · PHIÊN BẢN 1', 'Label/Overline', 'text/on-brand', 'Overline'));
  cover.appendChild(await text('CLB Kết nối — Design System', 'Display/Large', 'text/on-brand', 'Title'));
  const d = await text('Nền tảng giao diện cho ứng dụng làm quen nội bộ CLB: màu, chữ, khoảng cách, icon và component dùng chung. Mọi màu và kích thước gắn với biến (Variables) — đổi màu thương hiệu chỉ cần sửa nhóm Primitives.', 'Body/Large', 'text/on-brand', 'Description');
  cover.appendChild(d); wrapText(d);
  const meta = await text('Font: Be Vietnam Pro · Khung thiết kế 390 × 844 · Lề màn hình 20 · Lưới 4', 'Body/Small Strong', 'text/on-brand', 'Meta');
  cover.appendChild(meta);
}

// ---------- Màu theo chức năng ----------
{
  const s = await section('Màu theo chức năng', 'Luôn dùng các biến này khi thiết kế (bg/ cho nền, text/ cho chữ, border/ cho viền, icon/ cho icon). Không dùng trực tiếp màu gốc.');
  const groups = [['Nền — bg/', 'bg/'], ['Chữ — text/', 'text/'], ['Viền — border/', 'border/'], ['Icon — icon/', 'icon/']];
  const colorColl = cols.find(c => c.name === 'Color');
  for (const [label, prefix] of groups) {
    const g = frame('VERTICAL', 'Group ' + prefix); g.itemSpacing = 12; s.appendChild(g); g.layoutSizingHorizontal = 'FILL';
    g.appendChild(await text(label, 'Heading/H3', 'text/primary', 'Group title'));
    const row = wrapRow(g, 'Swatches', 16);
    const vars = allVars.filter(v => v.variableCollectionId === colorColl.id && v.name.startsWith(prefix));
    for (const v of vars) {
      const sw = frame('VERTICAL', v.name); sw.itemSpacing = 6; row.appendChild(sw); fixWidth(sw, 168);
      const chip = figma.createRectangle(); chip.name = 'Color'; chip.resize(168, 64); chip.cornerRadius = 12;
      chip.fills = [paint(v.name)]; chip.strokes = [paint('border/default')]; chip.strokeWeight = 1;
      sw.appendChild(chip);
      sw.appendChild(await text(v.name, 'Body/Small Strong', 'text/primary', 'Name'));
      const { val, alias } = await resolve(v);
      sw.appendChild(await text((alias || '') + '  ' + (val && val.r !== undefined ? rgbHex(val) : ''), 'Label/Small', 'text/tertiary', 'Value'));
    }
  }
}

// ---------- Màu gốc ----------
{
  const s = await section('Màu gốc (Primitives)', 'Bảng màu nguồn, ẩn khỏi bảng chọn màu. Muốn đổi màu thương hiệu: sửa các biến coral/* trong collection Primitives.');
  const primColl = cols.find(c => c.name === 'Primitives');
  const families = {};
  for (const v of allVars.filter(v => v.variableCollectionId === primColl.id)) {
    const fam = v.name.split('/')[0]; (families[fam] = families[fam] || []).push(v);
  }
  for (const [fam, vars] of Object.entries(families)) {
    const g = frame('HORIZONTAL', 'Family ' + fam); g.itemSpacing = 8; g.counterAxisAlignItems = 'CENTER';
    s.appendChild(g);
    const lab = await text(fam, 'Body/Medium Strong', 'text/primary', 'Family'); g.appendChild(lab); lab.resize(96, lab.height); lab.textAutoResize = 'HEIGHT';
    for (const v of vars) {
      const sw = frame('VERTICAL', v.name); sw.itemSpacing = 4; g.appendChild(sw);
      const r = figma.createRectangle(); r.resize(96, 48); r.cornerRadius = 8; r.name = 'Color';
      r.fills = [figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', v)];
      r.strokes = [paint('border/default')]; r.strokeWeight = 1; sw.appendChild(r);
      const { val } = await resolve(v);
      sw.appendChild(await text(v.name.split('/')[1] + ' · ' + rgbHex(val), 'Label/Small', 'text/secondary', 'Label'));
    }
  }
}

// ---------- Kiểu chữ ----------
{
  const s = await section('Kiểu chữ', 'Be Vietnam Pro hiển thị tốt dấu tiếng Việt. Chỉ dùng các text style dưới đây; không tự đặt cỡ chữ lẻ.');
  const list = frame('VERTICAL', 'Type scale'); list.itemSpacing = 0; s.appendChild(list); list.layoutSizingHorizontal = 'FILL';
  for (const st of textStyles) {
    const row = frame('HORIZONTAL', st.name); row.itemSpacing = 32; row.counterAxisAlignItems = 'CENTER'; row.paddingTop = 16; row.paddingBottom = 16;
    row.strokes = [paint('border/default')]; row.strokeTopWeight = 0; row.strokeLeftWeight = 0; row.strokeRightWeight = 0; row.strokeBottomWeight = 1;
    list.appendChild(row); row.layoutSizingHorizontal = 'FILL';
    const meta = frame('VERTICAL', 'Meta'); meta.itemSpacing = 2; row.appendChild(meta); fixWidth(meta, 260);
    meta.appendChild(await text(st.name, 'Body/Medium Strong', 'text/primary', 'Name'));
    const lh = st.lineHeight.unit === 'PIXELS' ? st.lineHeight.value : 'auto';
    meta.appendChild(await text(`${st.fontName.style} · ${st.fontSize}/${lh} · ls ${st.letterSpacing.value}`, 'Label/Small', 'text/tertiary', 'Spec'));
    const sample = figma.createText(); await sample.setTextStyleIdAsync(st.id);
    sample.characters = st.name.startsWith('Number') ? '3/5 · 86%' : st.name.includes('Overline') ? 'CLB KẾT NỐI' : 'Kết nối chân thành, làm quen an toàn';
    sample.fills = [paint('text/primary')]; sample.name = 'Sample'; row.appendChild(sample); sample.layoutSizingHorizontal = 'FILL';
  }
}

// ---------- Khoảng cách ----------
{
  const s = await section('Khoảng cách', 'Lưới 4. Lề màn hình 20 (space/xl). Khoảng giữa các khối 16 (space/lg). Trong thẻ 12 (space/md).');
  const list = frame('VERTICAL', 'Spacing scale'); list.itemSpacing = 12; s.appendChild(list);
  for (const v of allVars.filter(v => v.name.startsWith('space/'))) {
    const row = frame('HORIZONTAL', v.name); row.itemSpacing = 24; row.counterAxisAlignItems = 'CENTER'; list.appendChild(row);
    const lab = await text(v.name, 'Body/Small Strong', 'text/primary', 'Name'); row.appendChild(lab); lab.resize(120, lab.height); lab.textAutoResize = 'HEIGHT';
    const { val } = await resolve(v);
    const bar = figma.createRectangle(); bar.name = 'Bar'; bar.resize(Math.max(val, 1) * 4, 16); bar.cornerRadius = 4; bar.fills = [paint('bg/brand')]; row.appendChild(bar);
    row.appendChild(await text(val + ' px', 'Body/Small', 'text/secondary', 'Value'));
  }
}

// ---------- Bo góc ----------
{
  const s = await section('Bo góc', 'Nút và ô nhập: radius/md (12). Thẻ: radius/lg (16). Hộp thoại: radius/xl (24). Chip, badge, avatar: radius/full.');
  const row = frame('HORIZONTAL', 'Radius scale'); row.itemSpacing = 32; s.appendChild(row);
  for (const v of allVars.filter(v => v.name.startsWith('radius/'))) {
    const it = frame('VERTICAL', v.name); it.itemSpacing = 8; it.counterAxisAlignItems = 'CENTER'; row.appendChild(it);
    const r = figma.createRectangle(); r.name = 'Shape'; r.resize(96, 96);
    for (const k of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) r.setBoundVariable(k, v);
    r.fills = [paint('bg/brand-subtle')]; r.strokes = [paint('border/brand')]; r.strokeWeight = 1.5; it.appendChild(r);
    const { val } = await resolve(v);
    it.appendChild(await text(v.name + ' · ' + val, 'Body/Small Strong', 'text/primary', 'Label'));
  }
}

// ---------- Đổ bóng ----------
{
  const s = await section('Đổ bóng & focus', 'Shadow/Card cho thẻ, Shadow/Raised cho phần tử nổi (tab đang chọn), Shadow/Overlay cho hộp thoại/toast, Focus/Ring cho ô nhập đang nhập.');
  const row = frame('HORIZONTAL', 'Effects'); row.itemSpacing = 40; row.paddingTop = 16; row.paddingBottom = 24; s.appendChild(row);
  for (const es of effectStyles) {
    const it = frame('VERTICAL', es.name); it.itemSpacing = 12; row.appendChild(it);
    const card = figma.createRectangle(); card.name = 'Sample'; card.resize(200, 120); card.cornerRadius = 16; card.fills = [paint('bg/surface')];
    if (es.name.startsWith('Focus')) { card.strokes = [paint('border/brand')]; card.strokeWeight = 2; }
    await card.setEffectStyleIdAsync(es.id); it.appendChild(card);
    it.appendChild(await text(es.name, 'Body/Small Strong', 'text/primary', 'Label'));
  }
}

// ---------- Nguyên tắc ----------
{
  const s = await section('Nguyên tắc dùng nhanh', null);
  const rules = [
    'Một màn hình chỉ có tối đa 1 nút Primary. Hành động không hoàn tác (hủy kết nối, chặn, xóa) dùng Button Danger và luôn qua Dialog xác nhận.',
    'Trước khi kết nối chỉ hiện: ảnh mờ (Photo/Blurred), mã hồ sơ, tuổi, tỉnh. Không đặt tên, số điện thoại hay ảnh rõ trong thẻ gợi ý/lời mời.',
    'Chữ trên nền màu: dùng text/on-brand trên bg/brand; text/brand trên bg/brand-subtle. Không dùng màu chữ xám nhạt hơn text/tertiary cho nội dung cần đọc.',
    'Vùng chạm tối thiểu 44 × 44 (size/control-md). Lề trái/phải màn hình 20.',
    'Hạn mức: lời mời 5/ngày (gửi và nhận), kết nối 5 trọn đời — hiển thị bằng Quota tile; khi hết dùng Empty state "Limit reached".',
  ];
  for (const r of rules) { const t = await text('•  ' + r, 'Body/Large', 'text/primary', 'Rule'); s.appendChild(t); wrapText(t); }
}

await figma.setCurrentPageAsync(page);
figma.viewport.scrollAndZoomIntoView([root]);
if (typeof print === 'function') print('PHẦN 2 XONG: đã tạo khung "DS / Foundations".');
figma.notify('CLB DS – Phần 2 xong');
