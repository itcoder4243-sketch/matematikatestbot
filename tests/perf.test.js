// Tezlik va xotira: rasm bir marta saqlanadi va keshlanadi, urinishlar rasm nusxasini yozmaydi, javoblar siqiladi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');

let ctx, A;
test.before(async () => { ctx = await startServer(); A = adminKit(ctx, await ctx.login(SUPER)); });
test.after(async () => { await ctx?.stop(); });

// 1×1 PNG
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test("rasm media jadvalida bir marta saqlanadi, havola uzoq keshlanadi, urinish faqat havolani oladi", async () => {
  await A.call('PUT', '/api/admin/settings', { open_access: true });
  const topic = await A.topic(2);
  const t = await A.test({ title: 'Rasmli', grade: 2 });
  const base = { grade: 2, topic_id: topic.id, test_ids: [t.id], active: true, kind: 'number', image: PNG };
  const q1 = await A.question({ ...base, text: 'Nechta?', answers: ['3'] });
  const q2 = await A.question({ ...base, text: 'Yana nechta?', answers: ['4'] });
  assert.match(q1.image, /^\/media\/[0-9a-f]{32}\.png$/);
  assert.equal(q2.image, q1.image, 'bir xil rasm — bitta yozuv');

  const img = await ctx.req('GET', q1.image, { raw: true });
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.match(img.headers.get('cache-control'), /immutable/);
  assert.equal((await ctx.req('GET', '/media/' + '0'.repeat(32) + '.png', { raw: true })).status, 404);
  assert.equal((await ctx.req('GET', '/media/../math.db', { raw: true })).status, 404);

  await A.activate(t.id);
  const stu = await ctx.login(5201);
  await ctx.req('POST', '/api/me/grade', { token: stu, body: { grade: 2 } });
  const att = (await ctx.req('POST', `/api/tests/${t.id}/start`, { token: stu, body: {} })).data.attempt_id;
  const st = await ctx.req('GET', '/api/attempts/' + att, { token: stu });
  assert.ok(st.data.questions.every((q) => q.image === q1.image));
  assert.ok(!JSON.stringify(st.data).includes('base64'), 'javobda ichki rasm yo\'q');
});

// node:http — fetch javobni o'zi ochib yuboradi, bu yerda esa siqilgan baytlar va sarlavhalar ko'rinadi
const http = require('node:http');
const rawGet = (url, headers = {}) => new Promise((ok, no) => http.get(url, { headers: { 'Accept-Encoding': 'gzip', 'X-Forwarded-For': '10.7.7.7', ...headers } }, (r) => {
  const chunks = []; r.on('data', (c) => chunks.push(c)); r.on('end', () => ok({ status: r.statusCode, headers: r.headers, body: Buffer.concat(chunks) }));
}).on('error', no));

test('katta JSON javoblar va statik fayllar gzip bilan beriladi; versiyali fayllar uzoq keshlanadi', async () => {
  const tok = await ctx.login(SUPER);
  const r = await rawGet(ctx.base + '/api/admin/questions?size=100', { Authorization: 'Bearer ' + tok });
  assert.equal(r.status, 200);
  // 1.5 KB dan kichik javob siqilmaydi, kattasi — gzip
  if (r.body.length < 1500) assert.equal(r.headers['content-encoding'], undefined);
  else assert.equal(r.headers['content-encoding'], 'gzip');
  const big = await rawGet(ctx.base + '/api/admin/audit', { Authorization: 'Bearer ' + tok });
  if (big.headers['content-encoding'] === 'gzip') assert.ok(require('node:zlib').gunzipSync(big.body).length > 1500);
  const plain = await rawGet(ctx.base + '/api/admin/questions?size=100', { Authorization: 'Bearer ' + tok, 'Accept-Encoding': 'identity' });
  assert.equal(plain.headers['content-encoding'], undefined, "gzip so'ramagan mijozga oddiy javob");

  const html = require('node:zlib').gunzipSync((await rawGet(ctx.base + '/')).body).toString();
  const css = /href="(\/css\/base\.css\?v=[^"]+)"/.exec(html)[1];
  const s = await rawGet(ctx.base + css);
  assert.equal(s.headers['content-encoding'], 'gzip');
  assert.match(s.headers['cache-control'], /immutable/);
  assert.equal((await rawGet(ctx.base + '/')).headers['cache-control'], 'no-cache');
});

test("sahifa tashqi fayllarni kutmaydi: Telegram skripti o'z serverdan, mijoz xatolari logga yoziladi", async () => {
  const html = require('node:zlib').gunzipSync((await rawGet(ctx.base + '/')).body).toString();
  assert.ok(!html.includes('telegram.org'), 'telegram.org kutilmaydi');
  assert.ok(!/<link rel="stylesheet" href="https:/.test(html), 'tashqi CSS sahifani to\'smaydi');
  const src = /src="(\/vendor\/telegram-web-app\.js\?v=[^"]+)"/.exec(html)[1];
  const js = await rawGet(ctx.base + src);
  assert.equal(js.status, 200);
  assert.equal(js.headers['content-encoding'], 'gzip');
  assert.match(require('node:zlib').gunzipSync(js.body).toString(), /WebApp/);

  const r = await ctx.req('POST', '/api/client-error', { body: { page: '/#/run/1', message: 'TestXato: x is undefined', where: 'core.js:1:2', tg: '8.0' }, ip: '10.8.8.8' });
  assert.equal(r.status, 200);
  await new Promise((ok) => setTimeout(ok, 100));
  assert.match(ctx.logs, /\[mijoz-xato\].*TestXato: x is undefined/);
});
