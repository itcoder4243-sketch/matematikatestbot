// Bitta fayl = bitta test: shablon → tekshiruv → yuklash → eksport → qayta yuklash (almashtirish).
// Kun savoli: o'z sinfida savol bo'lmasa ham, shu sinfga ochiq testdan chiqadi; admin belgilagani ustun.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');
const { parseXlsx, toXlsx, toCsv } = require('../server/utils/sheets');

let ctx, A;
test.before(async () => {
  ctx = await startServer(); A = adminKit(ctx, await ctx.login(SUPER));
  await A.call('PUT', '/api/admin/settings', { open_access: true });
});
test.after(async () => { await ctx?.stop(); });

const fileOf = (name, buf) => ({ name, file: 'data:application/octet-stream;base64,' + buf.toString('base64') });
const download = async (url) => Buffer.from(await (await ctx.req('GET', url, { raw: true })).arrayBuffer());

test('shablon: sozlamalar, namuna savollar va qo\'llanma varag\'i; namunasi bilan yuklansa to\'g\'ri test bo\'ladi', async () => {
  const { url } = await A.call('POST', '/api/admin/tests/template', { format: 'xlsx' });
  const buf = await download(url);
  const rows = parseXlsx(buf);
  assert.equal(rows[0][0], 'test_nomi');
  assert.ok(rows.some((r) => r[1] === 'tur' && r[2] === 'savol'));
  const p = await A.call('POST', '/api/admin/tests/import/preview', fileOf('shablon.xlsx', buf));
  assert.equal(p.invalid, 0, JSON.stringify(p.rows.filter((r) => !r.ok)));
  assert.equal(p.valid, 7);
  assert.equal(p.settings.grade, 3);
});

test("fayldan test: yaratiladi, savollar tasdiqlanadi, o'quvchi ko'radi; eksport qilib qayta yuklash testni yangilaydi", async () => {
  const rows = [
    ['test_nomi', 'Fayl testi'], ['sinf', '2'], ['vaqt_daqiqa', '15'], ['ochiq_sinflar', 'hamma'], ['holat', 'faol'], ['mavzu', 'Yangi mavzu'], [],
    ['mavzu', 'tur', 'savol', 'A', 'B', 'C', 'D', 'javob', 'qoshimcha', 'murakkablik', 'yechim'],
    ['', 'mcq', '2 + 2 = ?', '3', '4', '5', '6', 'B', '', '1', '2 + 2 = 4'],
    ['', 'number', '5 · 6 = ?', '', '', '', '', '30', 'ta', '1', ''],
    ['', 'sequence', 'Davom ettiring', '', '', '', '', '8', '2; 4; 6; ?', '2', ''],
  ];
  const p = await A.call('POST', '/api/admin/tests/import/preview', fileOf('t.csv', Buffer.from(toCsv(rows))));
  assert.equal(p.valid, 3);
  assert.deepEqual(p.new_topics, ['Yangi mavzu']);
  const r = await A.call('POST', '/api/admin/tests/import/commit', fileOf('t.csv', Buffer.from(toCsv(rows))));
  assert.equal(r.imported, 3);
  assert.equal(r.status, 'active');

  const t = await A.call('GET', '/api/admin/tests/' + r.test_id);
  assert.equal(t.time_limit_sec, 900);
  assert.deepEqual(t.grades, [1, 2, 3, 4]);
  assert.ok(t.questions.every((q) => q.active === 1));

  const stu = await ctx.login(7301);
  await ctx.req('POST', '/api/me/grade', { token: stu, body: { grade: 4 } });
  const list = (await ctx.req('GET', '/api/tests', { token: stu })).data;
  assert.ok(list.some((x) => x.id === r.test_id), "4-sinf o'quvchisi ham ko'radi");

  // ikkinchi marta — almashtirishsiz rad etiladi
  const again = await ctx.req('POST', '/api/admin/tests/import/commit', { token: await ctx.login(SUPER), body: fileOf('t.csv', Buffer.from(toCsv(rows))), ip: '10.9.9.9' });
  assert.equal(again.status, 400);

  // eksport → bitta savol qo'shib qayta yuklash (almashtirish)
  const { url } = await A.call('POST', `/api/admin/tests/${r.test_id}/export`, { format: 'xlsx' });
  const ex = parseXlsx(await download(url));
  assert.equal(ex[0][1], 'Fayl testi');
  ex.push(['Yangi mavzu', 'compare', 'Taqqoslang', '', '', '', '', '', '', '>', '7 | 5', '1', '', '', '']);
  const r2 = await A.call('POST', '/api/admin/tests/import/commit', { ...fileOf('t.xlsx', toXlsx(ex)), replace: true });
  assert.equal(r2.test_id, r.test_id);
  assert.equal(r2.imported, 4);
  const t2 = await A.call('GET', '/api/admin/tests/' + r.test_id);
  assert.equal(t2.questions.length, 4);
});

test('faylda xato bo\'lsa — qaysi qator ekani aytiladi va hech narsa yozilmaydi', async () => {
  const rows = [['test_nomi', 'Xatoli'], ['sinf', '3'], ['mavzu', 'Mantiqiy fikrlash'], [], ['tur', 'savol', 'A', 'B', 'javob'],
    ['mcq', 'Savol', '1', '2', 'Z'], ['number', 'Javobsiz', '', '', '']];
  const p = await A.call('POST', '/api/admin/tests/import/preview', fileOf('x.csv', Buffer.from(toCsv(rows))));
  assert.equal(p.invalid, 2);
  assert.deepEqual(p.rows.map((r) => r.line), [6, 7]);
  const c = await ctx.req('POST', '/api/admin/tests/import/commit', { token: await ctx.login(SUPER), body: fileOf('x.csv', Buffer.from(toCsv(rows))), ip: '10.9.9.9' });
  assert.equal(c.status, 400);
  assert.ok(!(await A.call('GET', '/api/admin/tests')).some((t) => t.title === 'Xatoli'));
});

test("kun savoli: o'z sinfida savol yo'q bo'lsa ham ochiq testdan chiqadi; admin belgilagan savol barcha sinflarga chiqadi", async () => {
  const stu = await ctx.login(7302);
  await ctx.req('POST', '/api/me/grade', { token: stu, body: { grade: 1 } });
  const d = (await ctx.req('GET', '/api/daily', { token: stu })).data;
  assert.equal(d.available, true, "1-sinfga ham kun savoli chiqadi");

  const q = (await A.call('GET', '/api/admin/questions?status=active&size=100')).rows.find((x) => x.kind === 'number');
  const day = (await A.call('GET', '/api/admin/daily'))[0].day;
  const tomorrow = (await A.call('GET', '/api/admin/daily')).find((p) => p.day !== day).day;
  const r = await A.call('PUT', '/api/admin/daily', { day: tomorrow, grade: 'all', question_id: q.id });
  assert.deepEqual(r.skipped, []);
  const plan = (await A.call('GET', '/api/admin/daily')).filter((p) => p.day === tomorrow);
  assert.ok(plan.every((p) => p.challenge?.question_id === q.id));
});
