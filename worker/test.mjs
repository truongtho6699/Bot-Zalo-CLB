import worker from './src/index.js';
import assert from 'node:assert';
const forwarded = [];
globalThis.fetch = async (url, init) => { forwarded.push({ url, body: JSON.parse(init.body) }); return new Response('{"ok":true}'); };
const env = { BOT_SECRET_TOKEN: 's3cret', GAS_URL: 'https://script.google.com/macros/s/X/exec', BOT_FORWARD_KEY: 'fwd' };
const waits = [];
const ctx = { waitUntil: p => waits.push(p) };
const req = (headers, body, path = '/zalo-bot') => new Request('https://w.example' + path, { method: 'POST', headers, body: JSON.stringify(body) });
assert.equal((await worker.fetch(req({}, {}), env, ctx)).status, 403);
assert.equal((await worker.fetch(req({ 'X-Bot-Api-Secret-Token': 'sai' }, {}), env, ctx)).status, 403);
const upd = { message: { chat: { id: 'C1' }, text: 'KN-12-ABCD' } };
assert.equal((await worker.fetch(req({ 'X-Bot-Api-Secret-Token': 's3cret' }, upd), env, ctx)).status, 200);
await Promise.all(waits);
assert.deepEqual(forwarded[0].body, { action: 'bot.webhook', key: 'fwd', update: upd });
assert.equal((await worker.fetch(new Request('https://w.example/health'), env, ctx)).status, 200);
console.log('Worker: 5 kiểm tra đạt');

// Không đặt BOT_SECRET_TOKEN: secret tự sinh từ BOT_FORWARD_KEY
import { webhookSecret } from './src/index.js';
const env2 = { GAS_URL: env.GAS_URL, BOT_FORWARD_KEY: 'fwd' };
const s2 = await webhookSecret(env2);
assert.match(s2, /^[0-9a-f]{40}$/);
assert.equal((await worker.fetch(req({ 'X-Bot-Api-Secret-Token': s2 }, upd), env2, ctx)).status, 200);
assert.equal((await worker.fetch(req({ 'X-Bot-Api-Secret-Token': 's3cret' }, upd), env2, ctx)).status, 403);
assert.equal((await worker.fetch(new Request('https://w.example/setup'), env2, ctx)).status, 200);
// /setup: token gọi getMe + setWebhook với secret tự sinh
const calls = [];
globalThis.fetch = async (u, init) => { calls.push({ u, body: JSON.parse(init.body) }); return Response.json({ ok: true, result: { account_name: 'Bot CLB' } }); };
const fd = new FormData(); fd.set('token', '123456:abcDEF_ghi');
const r = await worker.fetch(new Request('https://w.example/setup', { method: 'POST', body: fd }), env2, ctx);
assert.equal(r.status, 200);
assert.deepEqual(calls[1], { u: 'https://bot-api.zaloplatforms.com/bot123456:abcDEF_ghi/setWebhook', body: { url: 'https://w.example/zalo-bot', secret_token: s2 } });
console.log('Worker: kiểm tra secret tự sinh và /setup đạt');
