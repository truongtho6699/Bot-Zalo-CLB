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

// Webhook Mini App: kiểm chữ ký sha256(giá trị A→Z + API key), chuyển sang Apps Script
import { zeventSignature } from './src/index.js';
{
  const fw = [];
  globalThis.fetch = async (u, init) => { fw.push(JSON.parse(init.body)); return new Response('{"ok":true}'); };
  const env3 = { GAS_URL: env.GAS_URL, BOT_FORWARD_KEY: 'fwd', MINIAPP_API_KEY: 'k1' };
  const ev = { event: 'user.revoke.consent', appId: '1', userId: '42', timestamp: 1670553442564 };
  const w = [];
  const mk = (sig, e = env3) => worker.fetch(new Request('https://w.example/zalo-miniapp', { method: 'POST', headers: sig ? { 'X-ZEvent-Signature': sig } : {}, body: JSON.stringify(ev) }), e, { waitUntil: p => w.push(p) });
  const good = await zeventSignature(ev, 'k1');
  const { createHash } = await import('node:crypto');
  assert.equal(good, createHash('sha256').update('1user.revoke.consent16705534425644' + '2' + 'k1').digest('hex'));
  assert.equal((await mk('sai')).status, 403);
  assert.equal((await mk(good)).status, 200);
  await Promise.all(w);
  assert.deepEqual(fw[0], { action: 'miniapp.webhook', key: 'fwd', event: ev });
  assert.equal((await mk('', { GAS_URL: env.GAS_URL, BOT_FORWARD_KEY: 'fwd' })).status, 200); // chưa có key: 200, không chuyển
  assert.equal(fw.length, 1);
  console.log('Webhook Mini App: 5 kiểm tra đạt');
}
