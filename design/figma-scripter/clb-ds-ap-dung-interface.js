// =====================================================================
// CLB Kết nối — Áp dụng Design System cho trang "Interface 1"
// Chạy bằng plugin Scripter. NÊN lưu phiên bản trước khi chạy:
//   File > Save to version history (đặt tên "Trước khi áp DS").
// Việc script làm:
//   1. Xóa các component lẻ "Type=..." sót lại từ lần chạy lỗi.
//   2. Đổi chữ sang Be Vietnam Pro, gắn text style gần nhất theo cỡ và độ đậm.
//   3. Đổi màu nhập tay sang biến màu của hệ thống theo vai trò
//      (chữ, nền, nút, viền, biểu tượng) → toàn bộ theo tông san hô.
//   4. Thay instance "Primary action" bằng Button (Style=Primary) của hệ thống.
// Không đụng vào bên trong instance của component hệ thống.
// Chạy lại được: phần nào đã đúng thì giữ nguyên.
// =====================================================================

const PAGE_NAME = 'Interface 1';
const FONT = 'Be Vietnam Pro';
const stat = { orphan: 0, text: 0, fill: 0, stroke: 0, swap: 0, skip: 0 };
const notes = [];

const page = figma.root.children.find(p => p.name === PAGE_NAME);
const compPage = figma.root.children.find(p => p.name === '🧩 Components');
if (!page || !compPage) throw new Error('Không thấy trang "' + PAGE_NAME + '" hoặc "🧩 Components"');
await page.loadAsync(); await compPage.loadAsync();
await figma.setCurrentPageAsync(page);

// ---------- Biến màu ----------
const VARS = {};
for (const v of await figma.variables.getLocalVariablesAsync('COLOR')) VARS[v.name] = v;
const need = (n) => { if (!VARS[n]) throw new Error('Thiếu biến màu: ' + n); return VARS[n]; };
const bindPaint = (p, name) => figma.variables.setBoundVariableForPaint(p, 'color', need(name));

// ---------- Text style ----------
const STYLES = [];
for (const s of await figma.getLocalTextStylesAsync()) {
  if (s.fontName.family !== FONT) continue;
  STYLES.push({ id: s.id, name: s.name, size: s.fontSize, w: weightOf(s.fontName.style) });
}
if (!STYLES.length) throw new Error('Không thấy text style dùng font ' + FONT);
for (const st of ['Regular', 'Medium', 'SemiBold', 'Bold']) await figma.loadFontAsync({ family: FONT, style: st });

function weightOf(style) {
  const s = (style || '').toLowerCase();
  if (s.includes('black') || s.includes('extra')) return 800;
  if (s.includes('bold') && !s.includes('semi')) return 700;
  if (s.includes('semi')) return 600;
  if (s.includes('medium')) return 500;
  return 400;
}
function pickStyle(size, w, upper) {
  if (upper && size <= 13) { const o = STYLES.find(s => s.name === 'Label/Overline'); if (o) return o; }
  let best = null, bestScore = 1e9;
  for (const s of STYLES) {
    if (s.name === 'Label/Overline' || s.name === 'Number/Large') continue;
    const score = Math.abs(s.size - size) * 10 + Math.abs(s.w - w) / 50;
    if (score < bestScore) { bestScore = score; best = s; }
  }
  return best;
}

// ---------- Phân loại màu ----------
function hsl(c) {
  const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b), l = (mx + mn) / 2;
  const d = mx - mn, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { s, l };
}
function roleFor(node, kind, c) {
  const { s, l } = hsl(c);
  // Có sắc màu thương hiệu: đủ bão hòa, không quá tối (chữ xanh đen vẫn là chữ chính), không gần trắng
  const tinted = s > 0.25 && l > 0.2 && l < 0.96;
  if (kind === 'text') {
    if (l > 0.9) return 'text/on-brand';
    if (tinted && l < 0.6) return 'text/brand';
    if (l < 0.3) return 'text/primary';
    if (l < 0.55) return 'text/secondary';
    return 'text/tertiary';
  }
  if (kind === 'stroke') {
    if (tinted) return 'border/brand';
    return l > 0.8 ? 'border/default' : 'border/strong';
  }
  // fill
  const isIcon = ['VECTOR', 'ELLIPSE', 'STAR', 'POLYGON', 'BOOLEAN_OPERATION', 'LINE'].includes(node.type) && node.width <= 32 && node.height <= 32;
  if (isIcon) {
    if (l > 0.9) return 'icon/on-brand';
    return tinted ? 'icon/brand' : 'icon/muted';
  }
  if (tinted) return l > 0.8 ? 'bg/brand-subtle' : 'bg/brand';
  if (l > 0.99) return 'bg/surface';
  if (l > 0.95) return 'bg/canvas';
  return 'bg/surface-muted';
}

// ---------- Duyệt cây, bỏ qua bên trong instance ----------
function walk(node, fn) {
  fn(node);
  if (node.type === 'INSTANCE') return;
  if ('children' in node) for (const c of [...node.children]) walk(c, fn);
}

// ---------- 1. Xóa component lẻ sót lại ----------
const hasProfileSet = !!compPage.findOne(n => n.type === 'COMPONENT_SET' && n.name === 'Profile card');
for (const n of [...page.children]) {
  if (n.type === 'COMPONENT' && /^Type=/.test(n.name)) {
    if (hasProfileSet) { n.remove(); stat.orphan++; }
    else notes.push('Giữ lại "' + n.name + '" vì chưa thấy bộ Profile card ở trang Components');
  }
}

// ---------- 4. Thay Primary action bằng Button hệ thống ----------
const btnSet = compPage.findOne(n => n.type === 'COMPONENT_SET' && n.name === 'Button');
let btnPrimary = null;
if (btnSet) {
  const want = ['Style=Primary, Size=Large, State=Default', 'Style=Primary, Size=Medium, State=Default'];
  for (const w of want) { btnPrimary = btnSet.children.find(c => c.name === w); if (btnPrimary) break; }
  if (!btnPrimary) btnPrimary = btnSet.children.find(c => /Style=Primary/.test(c.name) && /State=Default/.test(c.name));
}
const localPrimary = page.children.find(n => n.type === 'COMPONENT' && n.name === 'Primary action');
if (btnPrimary && localPrimary) {
  const insts = page.findAll(n => n.type === 'INSTANCE');
  for (const i of insts) {
    const mc = await i.getMainComponentAsync();
    if (mc !== localPrimary) continue;
    const t = i.findOne(n => n.type === 'TEXT');
    const label = t ? t.characters : null;
    const parent = i.parent, wasStretch = i.layoutAlign === 'STRETCH', w = i.width;
    i.swapComponent(btnPrimary);
    const key = Object.keys(i.componentProperties).find(k => k.startsWith('Label') && i.componentProperties[k].type === 'TEXT');
    if (label && key) i.setProperties({ [key]: label });
    const inAuto = parent && 'layoutMode' in parent && parent.layoutMode !== 'NONE';
    if (inAuto && (wasStretch || w > 200)) { try { i.layoutSizingHorizontal = 'FILL'; } catch (e) { i.resize(w, i.height); } }
    else i.resize(w, i.height);
    stat.swap++;
  }
} else notes.push(btnPrimary ? 'Không thấy component "Primary action" trên trang' : 'Không thấy biến thể Button Style=Primary ở trang Components');

// ---------- 2 & 3. Chữ và màu ----------
const fontsLoaded = new Set();
async function loadFont(f) { const k = f.family + '|' + f.style; if (!fontsLoaded.has(k)) { try { await figma.loadFontAsync(f); } catch (e) {} fontsLoaded.add(k); } }

const nodes = [];
for (const top of page.children) walk(top, n => nodes.push(n));

for (const n of nodes) {
  if (n.removed) continue;
  // Màu nền / chữ
  if ('fills' in n && Array.isArray(n.fills) && n.fills.length) {
    let changed = false;
    const fills = n.fills.map(f => {
      if (f.type !== 'SOLID' || f.visible === false || (f.boundVariables && f.boundVariables.color)) return f;
      changed = true;
      return bindPaint(f, roleFor(n, n.type === 'TEXT' ? 'text' : 'fill', f.color));
    });
    if (changed) {
      if (n.type === 'TEXT') { for (const seg of n.getStyledTextSegments(['fontName'])) await loadFont(seg.fontName); }
      n.fills = fills; stat.fill++;
    }
  }
  // Viền
  if ('strokes' in n && Array.isArray(n.strokes) && n.strokes.length) {
    let changed = false;
    const strokes = n.strokes.map(f => {
      if (f.type !== 'SOLID' || f.visible === false || (f.boundVariables && f.boundVariables.color)) return f;
      changed = true; return bindPaint(f, roleFor(n, 'stroke', f.color));
    });
    if (changed) { n.strokes = strokes; stat.stroke++; }
  }
  // Chữ
  if (n.type === 'TEXT') {
    const segs = n.getStyledTextSegments(['fontName', 'fontSize', 'textStyleId', 'textCase']);
    let did = false;
    for (const seg of segs) {
      if (seg.textStyleId && STYLES.some(s => s.id === seg.textStyleId)) continue;
      await loadFont(seg.fontName);
      const upper = seg.textCase === 'UPPER' || (seg.characters === seg.characters.toUpperCase() && /[A-ZÀ-Ỹ]/.test(seg.characters));
      const st = pickStyle(seg.fontSize, weightOf(seg.fontName.style), upper);
      await n.setRangeTextStyleIdAsync(seg.start, seg.end, st.id);
      did = true;
    }
    if (did) stat.text++;
  }
}

const msg = [
  'ÁP DỤNG DS XONG:',
  `- Xóa component lẻ: ${stat.orphan}`,
  `- Thay Primary action → Button: ${stat.swap}`,
  `- Khối chữ gắn text style: ${stat.text}`,
  `- Node đổi màu nền/chữ sang biến: ${stat.fill}`,
  `- Node đổi màu viền sang biến: ${stat.stroke}`,
  ...notes.map(x => '! ' + x),
  'Chạy lại clb-ds-kiem-tra-interface.js để xem còn sót gì.',
].join('\n');
if (typeof print === 'function') print(msg); else console.log(msg);
figma.notify('Đã áp dụng Design System cho ' + PAGE_NAME);
