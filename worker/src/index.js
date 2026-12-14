/**
 * Cầu nối webhook Zalo Bot → Google Apps Script.
 * Zalo Bot gửi POST kèm header X-Bot-Api-Secret-Token; Worker kiểm tra rồi chuyển tiếp
 * sang Web App Apps Script với khóa nội bộ BOT_FORWARD_KEY. Worker không lưu dữ liệu.
 *
 * Biến môi trường (Cloudflare → Worker → Settings → Variables and Secrets):
 *   GAS_URL           – URL Web App (…/exec)
 *   BOT_FORWARD_KEY   – (Secret) trùng Script Properties BOT_FORWARD_KEY
 *   BOT_SECRET_TOKEN  – (không bắt buộc) nếu bỏ trống, tự sinh từ BOT_FORWARD_KEY
 *
 * Đặt webhook: mở https://<worker>/setup, dán Token bot. Token chỉ dùng cho lần gọi đó, không lưu.
 */
const BOT_API = 'https://bot-api.zaloplatforms.com/bot';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') {
      return Response.json({ ok: true, service: 'clb-bot-bridge', configured: !!(env.GAS_URL && env.BOT_FORWARD_KEY) });
    }
    if (url.pathname === '/setup') return setup(request, env, url);
    if (url.pathname === '/zalo-miniapp') return miniappWebhook(request, env, ctx);
    if (request.method !== 'POST' || url.pathname !== '/zalo-bot') {
      return new Response('Not found', { status: 404 });
    }
    const expected = await webhookSecret(env);
    const secret = request.headers.get('X-Bot-Api-Secret-Token') || '';
    if (!expected || !timingSafeEqual(secret, expected)) {
      return new Response('Forbidden', { status: 403 });
    }
    let update;
    try { update = await request.json(); } catch (e) { return new Response('Bad request', { status: 400 }); }

    // Trả 200 ngay cho Zalo, chuyển tiếp chạy nền (Apps Script có thể mất vài giây).
    console.log('Tin từ Zalo, cấu trúc:', shape(update));
    ctx.waitUntil(forward(env, update));
    return Response.json({ ok: true });
  },
};

/**
 * Webhook Mini App (Zalo gửi khi người dùng rút lại sự đồng ý và xóa dữ liệu: event user.revoke.consent).
 * Chữ ký X-ZEvent-Signature = sha256(giá trị các trường theo tên A→Z nối lại + API Key Open APIs).
 * Có MINIAPP_API_KEY thì kiểm chữ ký rồi chuyển sang Apps Script; chưa có thì trả 200 nhưng không xử lý.
 */
async function miniappWebhook(request, env, ctx) {
  if (request.method !== 'POST') return Response.json({ ok: true, service: 'clb-miniapp-webhook' });
  let data;
  try { data = await request.json(); } catch (e) { return Response.json({ ok: true }); }
  if (!env.MINIAPP_API_KEY) { console.log('Webhook Mini App: chưa đặt MINIAPP_API_KEY, bỏ qua', data && data.event); return Response.json({ ok: true }); }
  const sig = (request.headers.get('X-ZEvent-Signature') || '').toLowerCase();
  if (!sig || !timingSafeEqual(sig, await zeventSignature(data, env.MINIAPP_API_KEY))) return new Response('Forbidden', { status: 403 });
  console.log('Webhook Mini App:', data.event);
  ctx.waitUntil(forwardBody(env, { action: 'miniapp.webhook', key: env.BOT_FORWARD_KEY, event: data }));
  return Response.json({ ok: true });
}

export async function zeventSignature(data, apiKey) {
  let content = '';
  for (const k of Object.keys(data).sort()) { const v = data[k]; content += (v && typeof v === 'object') ? JSON.stringify(v) : v; }
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content + apiKey));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Chuỗi bí mật của webhook: BOT_SECRET_TOKEN nếu có, không thì HMAC từ BOT_FORWARD_KEY. */
export async function webhookSecret(env) {
  if (env.BOT_SECRET_TOKEN) return env.BOT_SECRET_TOKEN;
  if (!env.BOT_FORWARD_KEY) return '';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.BOT_FORWARD_KEY),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('zalo-bot-webhook')));
  return [...sig.slice(0, 20)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function setup(request, env, url) {
  const missing = ['GAS_URL', 'BOT_FORWARD_KEY'].filter(k => !env[k]);
  if (request.method === 'GET') return page(setupForm(missing));
  if (request.method !== 'POST') return new Response('Not found', { status: 404 });
  if (missing.length) return page('<p class="err">Worker còn thiếu biến: ' + missing.join(', ') + '.</p>', 400);
  const form = await request.formData();
  const token = String(form.get('token') || '').trim();
  if (!/^[A-Za-z0-9:_\-]{10,200}$/.test(token)) return page('<p class="err">Token không đúng dạng. Quay lại và dán lại.</p>', 400);
  const hook = url.origin + '/zalo-bot';
  const call = async (method, body) => {
    const r = await fetch(BOT_API + token + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    let j; try { j = await r.json(); } catch (e) { j = { ok: false, description: 'HTTP ' + r.status }; }
    return j;
  };
  const me = await call('getMe');
  if (!me.ok) return page('<p class="err">Zalo từ chối Token: ' + esc(me.description || JSON.stringify(me)) + '</p>', 400);
  const set = await call('setWebhook', { url: hook, secret_token: await webhookSecret(env) });
  const info = await call('getWebhookInfo');
  const ok = !!set.ok;
  const name = (me.result && (me.result.account_name || me.result.display_name || me.result.name)) || '';
  return page((ok ? '<p class="ok">Đã nối webhook cho bot <b>' + esc(name) + '</b>.</p><p>Nhắn thử cho bot một tin bất kỳ, bot sẽ trả lời hướng dẫn bật thông báo.</p>'
    : '<p class="err">Đặt webhook chưa được: ' + esc(set.description || JSON.stringify(set)) + '</p>') +
    '<details><summary>Chi tiết</summary><pre>' + esc(JSON.stringify({ webhook: hook, setWebhook: set, getWebhookInfo: info }, null, 2)) + '</pre></details>', ok ? 200 : 502);
}

function setupForm(missing) {
  return '<h1>Nối Zalo Bot với Góc Kết Nối</h1>' +
    (missing.length ? '<p class="err">Worker còn thiếu biến: ' + missing.join(', ') + '. Thêm trong Cloudflare → Settings → Variables and Secrets rồi tải lại trang.</p>' : '') +
    '<form method="post"><label>Token Zalo Bot<input name="token" type="password" autocomplete="off" required></label>' +
    '<p class="hint">Lấy ở bot.zaloplatforms.com. Token chỉ dùng để đặt webhook lần này, Worker không lưu.</p>' +
    '<button' + (missing.length ? ' disabled' : '') + '>Nối webhook</button></form>';
}

function page(body, status = 200) {
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Góc Kết Nối · Bot</title>' +
    '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;color:#2B2226}h1{font-size:22px;color:#8A2843}' +
    'label{display:block;font-weight:600}input{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px;font-size:16px;border:1px solid #c9b8be;border-radius:10px}' +
    'button{margin-top:12px;padding:12px 20px;font-size:16px;border:0;border-radius:10px;background:#B23A5A;color:#fff}button:disabled{opacity:.5}' +
    '.hint{color:#5E4D54;font-size:14px}.ok{color:#1d6b3a;font-weight:600}.err{color:#a3201f;font-weight:600}pre{white-space:pre-wrap;font-size:12px;background:#FDF2F4;padding:10px;border-radius:8px}</style>' +
    body, { status, headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function forward(env, update) {
  return forwardBody(env, { action: 'bot.webhook', key: env.BOT_FORWARD_KEY, update });
}

async function forwardBody(env, payload) {
  const body = JSON.stringify(payload);
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      // Apps Script trả 302 sang googleusercontent; fetch tự theo redirect (POST → GET là đúng ý Apps Script).
      const res = await fetch(env.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' });
      if (res.ok) {
        const txt = await res.text();
        if (!/"ok"\s*:\s*true/.test(txt)) console.log('GAS từ chối:', txt.slice(0, 200));
        return;
      }
      console.log('GAS trả', res.status);
    } catch (e) {
      console.log('Lỗi chuyển tiếp', e && e.message);
    }
    await new Promise(r => setTimeout(r, 1500));
  }
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Tên các trường của update (không ghi nội dung tin nhắn) để dò lỗi định dạng. */
function shape(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 2) return typeof o;
  return '{' + Object.keys(o).map(k => k + (o[k] && typeof o[k] === 'object' ? ':' + shape(o[k], depth + 1) : '')).join(',') + '}';
}
