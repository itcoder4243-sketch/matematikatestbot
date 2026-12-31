// Rag'batlantirish: to'g'ri javob har doim XP beradi (qayta ishlaganda kamayadi, lekin 0 bo'lmaydi),
// tezkor mashq kuniga 5 martagacha to'liq; natija ekranida XP va ball nega shunday ekani tushuntiriladi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');

let ctx, A, stu, T;
test.before(async () => {
  ctx = await startServer();
  A = adminKit(ctx, await ctx.login(SUPER));
  await A.call('PUT', '/api/admin/settings', { open_access: true });
  const topic = await A.topic(4);
  T = await A.test({ title: '4-sinf: Rag\'bat', grade: 4, question_count: 3 });
  for (const text of ['6 + 6 = ?', '3 × 4 = ?', '24 : 2 = ?']) {
    await A.question({ grade: 4, topic_id: topic.id, test_ids: [T.id], active: true, kind: 'mcq', text, options: ['12', '13', '14'], correct: 0, difficulty: 2 });
  }
  await A.activate(T.id);
  stu = await ctx.login(4401);
  await ctx.req('POST', '/api/me/grade', { token: stu, body: { grade: 4 } });
});
test.after(async () => { await ctx?.stop(); });

// Boshlaydi, hamma savolga "12" deb javob beradi (hammasi to'g'ri), tugatadi va natijani qaytaradi
async function play(url) {
  const id = (await ctx.req('POST', url, { token: stu, body: {} })).data.attempt_id;
  const s = (await ctx.req('GET', '/api/attempts/' + id, { token: stu })).data;
  for (const q of s.questions) await ctx.req('PUT', `/api/attempts/${id}/answers/${q.pos}`, { token: stu, body: { answer: q.options.indexOf('12') } });
  await ctx.req('POST', `/api/attempts/${id}/finish`, { token: stu, body: {} });
  return (await ctx.req('GET', `/api/attempts/${id}/result`, { token: stu })).data;
}

test("bir testni bir kunda qayta ishlash: XP kamayadi, lekin hech qachon 0 bo'lmaydi; tushuntirish chiqadi", async () => {
  const xp = [], notes = [];
  for (let i = 0; i < 5; i++) { const r = await play(`/api/tests/${T.id}/start`); assert.equal(r.correct, 3); xp.push(r.xp); notes.push(r.notes); }
  // 3 ta to'g'ri × murakkablik 2 → ball 60, XP = 60/2 + 10 = 40
  assert.deepEqual(xp, [40, 20, 10, 10, 10]);
  assert.equal(notes[0].xp, undefined, "birinchi urinishda XP to'liq — izoh yo'q");
  assert.match(notes[1].xp, /2-marta.*50%/);
  assert.match(notes[4].xp, /5-marta.*25%/);
  assert.equal(notes[0].ball, '🏆 +60 ball');
  assert.match(notes[1].ball, /Rekordingiz: 60 ball/);
  const me = (await ctx.req('GET', '/api/me', { token: stu })).data;
  assert.equal(me.score, 60, 'ball eng yaxshi natija bo\'yicha bir marta qo\'shiladi');
});

test("tezkor mashq: kuniga 5 tagacha to'liq XP, keyin yarmi (0 emas)", async () => {
  const xp = [];
  let last;
  for (let i = 0; i < 6; i++) { last = await play('/api/practice/quick'); xp.push(last.xp); }
  assert.deepEqual(xp, [40, 40, 40, 40, 40, 20]);
  assert.match(last.notes.xp, /6-mashq/);
  assert.equal(last.notes.ball, undefined, 'mashqda rekord balli yo\'q');
});
