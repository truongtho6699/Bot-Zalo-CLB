// Sinh miniapp/src/lib/meta-default.json từ Apps Script (danh mục + gói mặc định) để app hiện ngay khi mở lần đầu,
// không phải chờ máy chủ. Chạy: node tools/gen-meta.js (sau khi đổi danh mục mặc định).
const fs = require('fs');
const prefix = fs.readFileSync(__dirname + '/../tests/gas-smoke.test.js', 'utf8').split('const IMG =')[0];
eval(prefix + '\n;global.__H = { G, ok };');
const H = global.__H;
H.G.menuSetup(); H.G.menuUpdateCatalogs();
const meta = H.ok('meta.catalogs', {});
fs.writeFileSync(__dirname + '/../miniapp/src/lib/meta-default.json', JSON.stringify(meta));
console.log('meta-default.json', JSON.stringify(meta).length, 'ký tự');
