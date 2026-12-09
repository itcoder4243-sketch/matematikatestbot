// 3-sinf 1–3-testlar import fayli: hammasi xatosiz import qilinadi, variantli (yopiq) savol yo'q,
// qoralama sifatida tushadi, tasdiqlangach o'quvchi kalitdagi javoblar bilan 100% oladi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');
const { TESTS, rows } = require('../database/imports/3-sinf-01-03-testlar');
const { toXlsx } = require('../server/utils/sheets');

let ctx, A;
test.before(async () => { ctx = await startServer(); A = adminKit(ctx, await ctx.login(SUPER)); });
test.after(async () => { await ctx?.stop(); });

const data = rows();
const H = data[0];
const recs = data.slice(1).map((r) => Object.fromEntries(H.map((h, i) => [h, r[i]])));

test("import fayli: 75 ta savol, yopiq (variantli) savol yo'q, har bir test 25 ta", () => {
  assert.equal(recs.length, 75);
  assert.equal(recs.filter((r) => r.tur === 'mcq').length, 0);
  for (const t of Object.values(TESTS)) assert.equal(recs.filter((r) => r.test === t).length, 25, t);
});

test('import: tekshiruvda xato yo\'q, saqlangach hammasi qoralama; tasdiqlangach o\'quvchi kalit javoblari bilan 100% oladi', async () => {
  const ids = {};
  for (const [k, title] of Object.entries(TESTS)) ids[k] = (await A.test({ title, grade: 3, question_count: 25, time_limit_sec: 2400, shuffle: false })).id;
  const file = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + toXlsx(data).toString('base64');
  const p = await A.call('POST', '/api/admin/questions/import/preview', { name: 'testlar.xlsx', file });
  assert.equal(p.invalid, 0, JSON.stringify(p.rows.filter((r) => !r.ok)));
  const c = await A.call('POST', '/api/admin/questions/import/commit', { name: 'testlar.xlsx', file });
  assert.equal(c.imported, 75);
  assert.equal((await A.call('GET', '/api/admin/questions?status=active')).total, 0, 'tasdiqsiz hech biri faol emas');
  await A.call('POST', '/api/admin/questions/status', { ids: c.ids, active: true });

  await A.call('PUT', '/api/admin/settings', { open_access: true });
  const stu = await ctx.login(3003);
  await ctx.req('POST', '/api/me/grade', { token: stu, body: { grade: 3 } });
  for (const k of Object.keys(TESTS)) {
    await A.activate(ids[k]);
    const att = (await ctx.req('POST', `/api/tests/${ids[k]}/start`, { token: stu, body: {} })).data.attempt_id;
    const st = (await ctx.req('GET', '/api/attempts/' + att, { token: stu })).data;
    const mine = recs.filter((r) => r.test === TESTS[k]);
    assert.equal(st.questions.length, 25);
    for (const q of st.questions) {
      const r = mine[q.pos]; // aralashtirish o'chirilgan — tartib fayldagidek
      let ans;
      if (q.kind === 'number' || q.kind === 'expression') ans = String(r.javob).split(';')[0].trim();
      if (q.kind === 'sequence') ans = String(r.javob).split(';').map((x) => x.trim());
      if (q.kind === 'compare') ans = r.javob;
      if (q.kind === 'match') {
        const pairs = 'ABCDEF'.split('').map((l) => r[l]).filter(Boolean).map((x) => x.split('=').slice(1).join('='));
        ans = pairs.map((right) => q.right.indexOf(right));
      }
      const s = await ctx.req('PUT', `/api/attempts/${att}/answers/${q.pos}`, { token: stu, body: { answer: ans } });
      assert.equal(s.status, 200, `${TESTS[k]} #${q.pos + 1}: ${JSON.stringify(s.data)}`);
    }
    await ctx.req('POST', `/api/attempts/${att}/finish`, { token: stu, body: {} });
    const res = (await ctx.req('GET', `/api/attempts/${att}/result`, { token: stu })).data;
    const wrong = res.review.filter((x) => !x.correct).map((x) => `#${x.pos + 1} ${x.kind}: ${x.user_text} ≠ ${x.correct_text}`);
    assert.deepEqual(wrong, [], TESTS[k]);
    assert.equal(res.percent, 100);
  }
});
