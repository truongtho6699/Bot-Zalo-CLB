/**
 * Cầu nối webhook Zalo Bot → Google Apps Script.
 * Zalo Bot gửi POST kèm header X-Bot-Api-Secret-Token; Worker kiểm tra rồi chuyển tiếp
 * sang Web App Apps Script với khóa nội bộ BOT_FORWARD_KEY. Worker không lưu dữ liệu.
 *
 * Biến môi trường (wrangler secret put …):
 *   BOT_SECRET_TOKEN  – chuỗi đã khai báo khi setWebhook
 *   GAS_URL           – URL Web App (…/exec)
 *   BOT_FORWARD_KEY   – trùng Script Properties BOT_FORWARD_KEY
 */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') {
      return Response.json({ ok: true, service: 'clb-bot-bridge' });
    }
    if (request.method !== 'POST' || url.pathname !== '/zalo-bot') {
      return new Response('Not found', { status: 404 });
    }
    const secret = request.headers.get('X-Bot-Api-Secret-Token') || '';
    if (!env.BOT_SECRET_TOKEN || !timingSafeEqual(secret, env.BOT_SECRET_TOKEN)) {
      return new Response('Forbidden', { status: 403 });
    }
    let update;
    try { update = await request.json(); } catch (e) { return new Response('Bad request', { status: 400 }); }

    // Trả 200 ngay cho Zalo, chuyển tiếp chạy nền (Apps Script có thể mất vài giây).
    ctx.waitUntil(forward(env, update));
    return Response.json({ ok: true });
  },
};

async function forward(env, update) {
  const body = JSON.stringify({ action: 'bot.webhook', key: env.BOT_FORWARD_KEY, update });
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      // Apps Script trả 302 sang googleusercontent; fetch tự theo redirect (POST → GET là đúng ý Apps Script).
      const res = await fetch(env.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' });
      if (res.ok) return;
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
