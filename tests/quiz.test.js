// Telegram guruh/kanal quizi: savollar so'rovnomaga to'g'ri aylanadi; faqat admin boshlaydi; natija chatga chiqadi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');

test('savol → quiz: admin javobi doim variantlar ichida va to\'g\'ri belgilangan; mos kelmaydigan savollar o\'tkaziladi', () => {
  const { toPoll } = require('../server/bot/quiz');
  const row = (kind, data, answer, extra = {}) => ({ id: 1, kind, text: 'Savol $\\frac{1}{4}$', image: null, data: JSON.stringify(data), answer: JSON.stringify(answer), steps: '["a","b"]', explanation: '', ...extra });
  for (let k = 0; k < 20; k++) { // variantlar tasodifiy — bir necha marta tekshiramiz
    const n = toPoll(row('number', { unit: 'sm' }, { values: ['4380'] }));
    assert.equal(n.options.length, 4);
    assert.equal(n.options[n.correct], '4 380 sm');
    assert.equal(new Set(n.options).size, 4);
    assert.equal(n.text, 'Savol 1/4');
    const t = toPoll(row('sequence', { items: [null, ':', null] }, { values: ['7', '45'] }));
    assert.equal(t.options[t.correct], '7:45');
    assert.ok(t.options.every((o) => /^\d+:\d{2}$/.test(o) && Number(o.split(':')[1]) < 60), t.options.join(' '));
    const sq = toPoll(row('sequence', { items: ['3', '6', '12', null] }, { values: ['24'] }));
    assert.equal(sq.options[sq.correct], '24');
  }
  const c = toPoll(row('compare', { left: '5 km', right: '4 800 m' }, { sign: '>' }));
  assert.deepEqual([c.options, c.correct], [['<', '>', '='], 1]);
  const m = toPoll(row('mcq', { options: ['6', '7', '8'] }, { index: 1 }));
  assert.deepEqual([m.options, m.correct], [['6', '7', '8'], 1]);
  assert.equal(toPoll(row('match', { left: ['a', 'b'], right: ['1', '2'] }, {})), null);
  assert.equal(toPoll(row('number', {}, { values: ['5'] }, { image: '/media/0123456789abcdef0123456789abcdef.svg' })), null, 'SVG rasm Telegramda ko\'rinmaydi');
});

let ctx, A;
test.before(async () => { ctx = await startServer({ env: { QUIZ_TIME_SCALE: '0.01' } }); A = adminKit(ctx, await ctx.login(SUPER)); });
test.after(async () => { await ctx?.stop(); });

const until = async (fn, ms = 8000) => { for (let i = 0; i < ms / 50; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } throw new Error('kutilgan holat bo\'lmadi'); };
const calls = (method) => ctx.tg.calls.filter((c) => c.method === method);
let upd = 1000;
const push = (u) => ctx.tg.updates.push({ update_id: ++upd, ...u });
const GROUP = { id: -100777, title: 'Matematika 3-A', type: 'supergroup' };

test("guruhda: oddiy a'zo /quiz yozsa — javob yo'q; admin /quiz → test → son → vaqt → savollar → g'oliblar e'loni", async () => {
  const topic = await A.topic(3);
  const t = await A.test({ title: 'Quiz testi', grade: 3 });
  await A.question({ grade: 3, topic_id: topic.id, test_ids: [t.id], active: true, kind: 'mcq', text: '2 + 2 = ?', options: ['3', '4', '5'], correct: 'B' });
  await A.question({ grade: 3, topic_id: topic.id, test_ids: [t.id], active: true, kind: 'number', text: '6 · 7 = ?', answers: ['42'] });
  await A.question({ grade: 3, topic_id: topic.id, test_ids: [t.id], active: true, kind: 'match', text: 'Moslang', pairs: [{ left: 'a', right: '1' }, { left: 'b', right: '2' }] });

  push({ message: { message_id: 1, chat: GROUP, from: { id: 5555, first_name: 'Bola' }, text: '/quiz' } });
  push({ message: { message_id: 2, chat: GROUP, from: { id: SUPER, first_name: 'Ustoz' }, text: '/quiz@test_math_bot' } });
  const menu = await until(() => calls('sendMessage').find((c) => c.params.chat_id === GROUP.id && /Qaysi testni/.test(c.params.text)));
  assert.equal(calls('sendMessage').filter((c) => c.params.chat_id === GROUP.id).length, 1, "oddiy a'zoga javob berilmadi");
  const btn = menu.params.reply_markup.inline_keyboard.flat().find((b) => b.text.includes('Quiz testi'));
  assert.match(btn.text, /2 savol/, 'moslashtirish savoli quizga kirmaydi');

  const cb = (data, from = SUPER) => push({ callback_query: { id: 'cb' + upd, from: { id: from }, data, message: { message_id: 50, chat: GROUP } } });
  cb(btn.callback_data, 5555); // a'zo bosa olmaydi
  await until(() => calls('answerCallbackQuery').find((c) => c.params.show_alert));
  cb(btn.callback_data);
  const cnt = await until(() => calls('editMessageText').find((c) => /Nechta savol/.test(c.params.text)));
  cb(cnt.params.reply_markup.inline_keyboard[0][0].callback_data);
  const tm = await until(() => calls('editMessageText').find((c) => /qancha vaqt/.test(c.params.text)));
  cb(tm.params.reply_markup.inline_keyboard[0].at(-1).callback_data); // 90 s — test vaqti 100 baravar tez
  await until(() => calls('editMessageText').find((c) => /quiz boshlanadi/.test(c.params.text)));

  // savol — tugmali xabar; variantlar qisqa bo'lgani uchun tugmalarning o'zida
  const isQ = (c) => c.params.chat_id === GROUP.id && c.params.reply_markup?.inline_keyboard?.flat().some((b) => /^a:/.test(b.callback_data));
  const q1 = await until(() => calls('sendMessage').find(isQ));
  assert.match(q1.params.text, /1\/2-savol/);
  const btns = q1.params.reply_markup.inline_keyboard.flat();
  assert.deepEqual(btns.map((b) => b.text), ['3', '4', '5']);
  const kid = (id, first_name, username, text) => push({ callback_query: { id: `k${id}-${upd}`, from: { id, first_name, username }, data: btns.find((b) => b.text === text).callback_data, message: { message_id: 1, chat: GROUP } } });
  kid(8001, 'Ali', 'ali_bola', '4');
  kid(8002, 'Vali', undefined, '3');
  kid(8001, 'Ali', 'ali_bola', '5'); // ikkinchi bosish hisobga olinmaydi
  const toasts = await until(() => { const t = calls('answerCallbackQuery').filter((c) => /^k800/.test(c.params.callback_query_id)); return t.length === 3 ? t : null; });
  assert.match(toasts[0].params.text, /To'g'ri/);
  assert.match(toasts[1].params.text, /noto'g'ri/);
  assert.match(toasts[2].params.text, /javob berdingiz/);

  // vaqt tugagach: tugmalar olinadi, to'g'ri javob va eng tez chiqadi
  const closed = await until(() => calls('editMessageText').find((c) => c.params.chat_id === GROUP.id && /To'g'ri javob/.test(c.params.text)), 15000);
  assert.match(closed.params.text, /To'g'ri javob: <b>B\) 4<\/b>/);
  assert.match(closed.params.text, /Javob berdi: 2 · to'g'ri: 1/);
  assert.match(closed.params.text, /Eng tez: Ali \(@ali_bola\)/);
  assert.deepEqual(closed.params.reply_markup.inline_keyboard, []);

  const res = await until(() => calls('sendMessage').find((c) => c.params.chat_id === GROUP.id && /yakunlandi/.test(c.params.text)), 15000);
  assert.equal(calls('sendMessage').filter(isQ).length, 2);
  assert.match(res.params.text, /🥇 Ali \(@ali_bola\) — 1\/2/);
  assert.match(res.params.text, /🥈 <a href="tg:\/\/user\?id=8002">Vali<\/a> — 0\/2/);
  assert.equal(res.params.parse_mode, 'HTML');
  assert.match(res.params.reply_markup.inline_keyboard[0][0].url, /t\.me\/test_math_bot\?start=quiz/);
  assert.equal(calls('sendPoll').length, 0, "so'rovnoma ishlatilmaydi");

  const d = await A.call('GET', '/api/admin/quiz');
  assert.ok(d.chats.some((c) => c.chat_id === GROUP.id), "guruh ro'yxatga tushdi");
  const h = d.history[0];
  assert.equal(h.status, 'done');
  assert.equal(h.participants, 2);
  const x = await A.call('POST', `/api/admin/quiz/runs/${h.id}/export`, {});
  assert.match(x.url, /^\/api\/dl\//);
});

test("admin paneldan boshlash va to'xtatish: kanalda ham bolalar ismi bilan qatnashadi, natija chatga chiqadi", async () => {
  const CH = { id: -100888, title: 'Matematika kanali', type: 'channel' };
  push({ my_chat_member: { chat: CH, new_chat_member: { status: 'administrator' } } });
  let d;
  for (let i = 0; i < 80; i++) { d = await A.call('GET', '/api/admin/quiz'); if (d.chats.some((c) => c.chat_id === CH.id)) break; await new Promise((r) => setTimeout(r, 50)); }
  assert.ok(d.chats.some((c) => c.chat_id === CH.id), "kanal ro'yxatga tushdi");
  const t = d.tests.find((x) => x.title === 'Quiz testi');
  await A.call('POST', '/api/admin/quiz/start', { chat_id: CH.id, test_id: t.id, sec: 600, count: 2 });
  const again = await ctx.req('POST', '/api/admin/quiz/start', { token: await ctx.login(SUPER), body: { chat_id: CH.id, test_id: t.id, sec: 60 }, ip: '10.9.9.9' });
  assert.equal(again.status, 400, 'bitta chatda bir vaqtda bitta quiz');
  const q = await until(() => calls('sendMessage').find((c) => c.params.chat_id === CH.id && c.params.reply_markup?.inline_keyboard?.flat().some((b) => /^a:/.test(b.callback_data))));
  push({ callback_query: { id: 'ch1', from: { id: 9001, first_name: 'Nodira' }, data: q.params.reply_markup.inline_keyboard[0][0].callback_data, message: { message_id: 2, chat: CH } } });
  await until(() => calls('answerCallbackQuery').find((c) => c.params.callback_query_id === 'ch1'));
  await A.call('POST', `/api/admin/quiz/${CH.id}/stop`, {});
  const res = calls('sendMessage').find((c) => c.params.chat_id === CH.id && /to'xtatildi/.test(c.params.text));
  assert.ok(res, 'natija kanalga chiqdi');
  assert.match(res.params.text, /Nodira/);
  assert.ok(calls('editMessageText').some((c) => c.params.chat_id === CH.id && /To'g'ri javob/.test(c.params.text)), "ochiq savol yopildi");
  assert.equal((await A.call('GET', '/api/admin/quiz')).running.length, 0);
});
