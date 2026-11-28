// =====================================================================
// CLB Kết nối — Kiểm tra trang "Interface 1"
// Chạy bằng plugin Scripter. Script chỉ ĐỌC, không sửa gì trong file.
// Kết quả hiện ở khung output của Scripter: bấm vào khung, Ctrl/Cmd + A,
// Ctrl/Cmd + C rồi dán lại cho Claude.
// =====================================================================

const PAGE_NAME = 'Interface 1';
const page = figma.root.children.find(p => p.name === PAGE_NAME);
if (!page) throw new Error('Không thấy trang "' + PAGE_NAME + '"');
await page.loadAsync();

const out = [];
const log = (s) => out.push(s);
const r = (n) => Math.round(n);
const hex = (c) => '#' + [c.r, c.g, c.b].map(v => r(v * 255).toString(16).padStart(2, '0')).join('');

// Màn hình = các frame / section cấp cao nhất trên trang
const screens = [];
for (const n of page.children) {
  if (n.type === 'SECTION') { for (const c of n.children) if (c.type === 'FRAME' || c.type === 'COMPONENT' || c.type === 'INSTANCE') screens.push(c); }
  else if (n.type === 'FRAME' || n.type === 'COMPONENT' || n.type === 'INSTANCE') screens.push(n);
}
log(`Trang "${PAGE_NAME}": ${page.children.length} node cấp cao, ${screens.length} màn hình`);

const total = { rawFill: 0, rawStroke: 0, noTextStyle: 0, wrongFont: 0, smallText: 0, smallTap: 0, detachedLike: 0, outside: 0 };

for (const s of screens) {
  const issues = [];
  const comps = {};
  const texts = [];
  const all = s.findAll(() => true);

  for (const n of all) {
    // Component được dùng
    if (n.type === 'INSTANCE') {
      const mc = await n.getMainComponentAsync();
      const key = mc ? (mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name) : '(mất component gốc)';
      comps[key] = (comps[key] || 0) + 1;
      if (mc && mc.remote === false && mc.parent && mc.parent.type === 'COMPONENT_SET' && /Button/i.test(mc.parent.name) && (n.height < 44 && !/Size=Small/.test(mc.name))) {
        issues.push(`Nút nhỏ hơn 44px: "${n.name}" ${r(n.width)}×${r(n.height)}`); total.smallTap++;
      }
    }
    // Node nằm trong instance thì do component quyết định, bỏ qua phần màu/chữ
    let insideInstance = false;
    for (let p = n.parent; p && p !== s; p = p.parent) if (p.type === 'INSTANCE') { insideInstance = true; break; }
    if (insideInstance) continue;

    // Frame trông như component bị tách (detach)
    if (n.type === 'FRAME' && /^(Button|Badge|Chip|Input|Profile card|Quota tile|Toast|Dialog|Empty state|Tab bar|Nav bar)/i.test(n.name)) {
      issues.push(`Có thể là component đã bị tách: frame "${n.name}"`); total.detachedLike++;
    }
    // Màu không gắn biến
    if ('fills' in n && Array.isArray(n.fills)) {
      for (const f of n.fills) {
        if (f.type === 'SOLID' && f.visible !== false && !(f.boundVariables && f.boundVariables.color) && !(n.fillStyleId)) {
          issues.push(`Màu nền chưa gắn biến: "${n.name}" (${n.type}) ${hex(f.color)}`); total.rawFill++; break;
        }
      }
    }
    if ('strokes' in n && Array.isArray(n.strokes)) {
      for (const f of n.strokes) {
        if (f.type === 'SOLID' && f.visible !== false && !(f.boundVariables && f.boundVariables.color) && !(n.strokeStyleId)) {
          issues.push(`Màu viền chưa gắn biến: "${n.name}" ${hex(f.color)}`); total.rawStroke++; break;
        }
      }
    }
    // Chữ
    if (n.type === 'TEXT') {
      texts.push(n.characters.replace(/\s+/g, ' ').slice(0, 80));
      if (!n.textStyleId || n.textStyleId === figma.mixed) { issues.push(`Chữ chưa dùng text style: "${n.characters.slice(0, 40)}"`); total.noTextStyle++; }
      const fn = n.fontName;
      if (fn !== figma.mixed && fn.family !== 'Be Vietnam Pro') { issues.push(`Font khác Be Vietnam Pro (${fn.family}): "${n.characters.slice(0, 40)}"`); total.wrongFont++; }
      if (n.fontSize !== figma.mixed && n.fontSize < 12) { issues.push(`Chữ nhỏ hơn 12px (${n.fontSize}): "${n.characters.slice(0, 40)}"`); total.smallText++; }
    }
    // Node tràn ra ngoài khung màn hình
    if (n.absoluteBoundingBox && s.absoluteBoundingBox && n.parent === s) {
      const a = n.absoluteBoundingBox, b = s.absoluteBoundingBox;
      if (a.x < b.x - 1 || a.y < b.y - 1 || a.x + a.width > b.x + b.width + 1) { issues.push(`Tràn khỏi khung: "${n.name}"`); total.outside++; }
    }
  }

  log('');
  log(`=== ${s.name} | ${r(s.width)}×${r(s.height)} | ${all.length} layer | auto layout: ${s.layoutMode || 'không'}`);
  log('Component: ' + (Object.keys(comps).length ? Object.entries(comps).map(([k, v]) => `${k}×${v}`).join(', ') : '(không dùng component nào)'));
  log('Chữ: ' + texts.slice(0, 40).join(' | ') + (texts.length > 40 ? ` | …(+${texts.length - 40})` : ''));
  const uniq = [...new Set(issues)];
  log(uniq.length ? 'Vấn đề (' + uniq.length + '):\n  - ' + uniq.slice(0, 25).join('\n  - ') + (uniq.length > 25 ? `\n  - …(+${uniq.length - 25})` : '') : 'Vấn đề: không thấy');
}

log('');
log('TỔNG: ' + Object.entries(total).map(([k, v]) => `${k}=${v}`).join(', '));
const msg = out.join('\n');
if (typeof print === 'function') print(msg); else console.log(msg);
figma.notify('Đã kiểm tra ' + screens.length + ' màn hình');
