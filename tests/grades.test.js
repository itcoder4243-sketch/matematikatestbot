// Testni bir nechta sinfga ochish: admin tanlagan sinflar ko'radi va ishlaydi, qolganlari — yo'q.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');

let ctx, A;
test.before(async () => { ctx = await startServer(); A = adminKit(ctx, await ctx.login(SUPER)); });
test.after(async () => { await ctx?.stop(); });

async function student(id, grade) {
  const tok = await ctx.login(id);
  await ctx.req('POST', '/api/me/grade', { token: tok, body: { grade } });
  return tok;
}
const visible = async (tok, id) => (await ctx.req('GET', '/api/tests', { token: tok })).data.some((t) => t.id === id);

test("test faqat admin tanlagan sinflarga ochiladi; o'z sinfi doim kiradi", async () => {
  await A.call('PUT', '/api/admin/settings', { open_access: true });
  const topic = await A.topic(3);
  const t = await A.test({ title: 'Jumboqlar', grade: 3 });
  assert.deepEqual(t.grades, [3], 'yangi test — faqat o\'z sinfi');
  await A.question({ grade: 3, topic_id: topic.id, test_ids: [t.id], active: true, kind: 'number', text: '2 + 2 = ?', answers: ['4'] });

  const g1 = await student(4101, 1), g2 = await student(4102, 2), g3 = await student(4103, 3);

  // 1 va 3-sinfga ochamiz (3 ro'yxatda bo'lmasa ham qo'shiladi)
  const r = await A.call('PATCH', '/api/admin/tests/' + t.id, { status: 'active', open_grades: [1] });
  assert.deepEqual(r.grades, [1, 3]);
  assert.equal(await visible(g1, t.id), true);
  assert.equal(await visible(g3, t.id), true);
  assert.equal(await visible(g2, t.id), false);
  assert.equal((await ctx.req('POST', `/api/tests/${t.id}/start`, { token: g1, body: {} })).status, 200);
  assert.equal((await ctx.req('POST', `/api/tests/${t.id}/start`, { token: g2, body: {} })).status, 403);

  // hammaga ochish, keyin yana faqat o'z sinfiga qaytarish
  assert.deepEqual((await A.call('PATCH', '/api/admin/tests/' + t.id, { open_grades: [1, 2, 3, 4] })).grades, [1, 2, 3, 4]);
  assert.equal(await visible(g2, t.id), true);
  assert.deepEqual((await A.call('PATCH', '/api/admin/tests/' + t.id, { open_grades: [] })).grades, [3]);
  assert.equal(await visible(g2, t.id), false);

  // noto'g'ri sinf rad etiladi
  await assert.rejects(A.call('PATCH', '/api/admin/tests/' + t.id, { open_grades: [7] }), /: 400 /);
});
