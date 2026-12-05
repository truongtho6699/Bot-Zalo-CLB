// =====================================================================
// Góc Kết Nối — Đổi màu thương hiệu từ san hô sang hồng mâm xôi theo logo
// Chạy bằng plugin "Scripter" trong file "CLB Kết nối — Mini App V1.1".
// NÊN lưu phiên bản trước: File > Save to version history ("Trước khi đổi màu logo").
//
// Script làm:
//   1. Collection "Primitives": đổi giá trị các biến coral/<bậc> sang thang hồng mâm xôi
//      lấy từ logo (bậc 500 = #B23A5A) và đổi tên coral/* thành rose/*.
//      Mọi biến ngữ nghĩa (bg/brand, text/brand…) trỏ tới coral/* tự đổi theo.
//   2. Kiểm tra độ tương phản: chữ trên nền thương hiệu và text/tertiary trên nền.
//      Nếu text/tertiary < 4.5:1 thì trỏ sang bậc xám đậm hơn trong cùng họ màu.
// Chạy lại được: chạy lần hai chỉ ghi lại cùng giá trị.
// =====================================================================

const ROSE = {
  50: '#FDF2F4', 100: '#FBE1E7', 200: '#F8C2CC', 300: '#EE8FA6', 400: '#D0587A',
  500: '#B23A5A', 600: '#9E2F4E', 700: '#8A2843', 800: '#6E1F35', 900: '#521728', 950: '#3A0F1C',
};
const report = [];
const say = (m) => report.push(m);

const hexToRgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const toHex = (c) => '#' + [c.r, c.g, c.b].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const lum = (c) => { const f = (v) => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const cols = await figma.variables.getLocalVariableCollectionsAsync();
const prim = cols.find(c => c.name === 'Primitives');
if (!prim) throw new Error('Không thấy collection "Primitives"');
const all = await figma.variables.getLocalVariablesAsync('COLOR');
const byId = {}; for (const v of all) byId[v.id] = v;

// ---------- 1) Đổi thang màu thương hiệu ----------
const steps = Object.keys(ROSE).map(Number);
const nearest = (n) => steps.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a);
let changed = 0;
for (const v of all.filter(v => v.variableCollectionId === prim.id)) {
  const [fam, stepStr] = v.name.split('/');
  if (!/^(coral|rose)$/i.test(fam)) continue;
  const step = Number(stepStr);
  if (!isFinite(step)) { say('Bỏ qua biến không có bậc số: ' + v.name); continue; }
  const hex = ROSE[step] || ROSE[nearest(step)];
  for (const modeId of Object.keys(v.valuesByMode)) v.setValueForMode(modeId, { ...hexToRgb(hex), a: 1 });
  if (fam.toLowerCase() === 'coral') v.name = 'rose/' + stepStr;
  changed++;
}
say(`Đã đổi ${changed} biến coral/* → rose/* theo logo (bậc 500 = ${ROSE[500]})`);
if (!changed) say('CHÚ Ý: không thấy biến coral/* nào trong Primitives — kiểm tra tên họ màu.');

// ---------- 2) Kiểm tra tương phản ----------
async function resolveVar(v, modeId) {
  let cur = v, guard = 0;
  while (cur && guard++ < 10) {
    const mode = modeId && cur.valuesByMode[modeId] !== undefined ? modeId : Object.keys(cur.valuesByMode)[0];
    const val = cur.valuesByMode[mode];
    if (val && val.type === 'VARIABLE_ALIAS') { cur = byId[val.id] || await figma.variables.getVariableByIdAsync(val.id); continue; }
    return val;
  }
  return null;
}
const sem = (n) => all.find(v => v.name === n);
const pairs = [['text/on-brand', 'bg/brand'], ['text/primary', 'bg/canvas'], ['text/secondary', 'bg/canvas'], ['text/tertiary', 'bg/canvas'], ['text/brand', 'bg/brand-subtle']];
for (const [fg, bg] of pairs) {
  const a = sem(fg), b = sem(bg); if (!a || !b) continue;
  const ca = await resolveVar(a), cb = await resolveVar(b); if (!ca || !cb) continue;
  const r = contrast(ca, cb);
  say(`${fg} ${toHex(ca)} trên ${bg} ${toHex(cb)}: ${r.toFixed(2)}:1 ${r >= 4.5 ? '✓' : '✗ dưới 4.5'}`);
}

// text/tertiary: trỏ sang bậc đậm hơn nếu chưa đạt
{
  const t = sem('text/tertiary'), canvas = sem('bg/canvas');
  if (t && canvas) {
    const bgc = await resolveVar(canvas);
    for (const modeId of Object.keys(t.valuesByMode)) {
      const val = t.valuesByMode[modeId];
      if (!val || val.type !== 'VARIABLE_ALIAS') continue;
      const target = byId[val.id]; if (!target) continue;
      const [fam] = target.name.split('/');
      const family = all.filter(v => v.variableCollectionId === prim.id && v.name.split('/')[0] === fam)
        .map(v => ({ v, step: Number(v.name.split('/')[1]) })).filter(x => isFinite(x.step)).sort((a, b) => a.step - b.step);
      const cur = await resolveVar(target);
      if (contrast(cur, bgc) >= 4.5) continue;
      for (const x of family) {
        if (x.step <= Number(target.name.split('/')[1])) continue;
        const c = await resolveVar(x.v);
        if (contrast(c, bgc) >= 4.5) {
          t.setValueForMode(modeId, { type: 'VARIABLE_ALIAS', id: x.v.id });
          say(`text/tertiary: ${target.name} → ${x.v.name} (${contrast(c, bgc).toFixed(2)}:1)`);
          break;
        }
      }
    }
  }
}

// Ghi chú trên trang Foundations nếu có
const found = figma.root.children.find(p => p.name === '🎨 Foundations & Icons');
if (found) {
  await found.loadAsync();
  for (const t of found.findAll(n => n.type === 'TEXT' && /coral\/\*/.test(n.characters))) {
    try { await figma.loadFontAsync(t.fontName); t.characters = t.characters.replace(/coral\/\*/g, 'rose/*'); } catch (e) { /* chữ nhiều font, bỏ qua */ }
  }
}
print(report.join('\n'));
