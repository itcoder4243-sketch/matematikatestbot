// Integratsion testlar: haqiqiy server jarayoni + soxta Telegram API.
// Kirish va xavfsizlik, guruh orqali kirish, test mexanizmi (6 tur), admin CRUD, import/eksport,
// hisobotlar, zaxira/tiklash, qayta ishga tushirish, bot /start.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, BOT_TOKEN, SUPER, sleep } = require('./helpers');
const S = require('../server/utils/sheets');

let ctx, sup, A;
const T = {}; // testlar orasida umumiy holat

test.before(async () => {
  ctx = await startServer();
  sup = await ctx.login(SUPER, { first_name: 'Bosh', last_name: 'Ustoz' });
  A = adminKit(ctx, sup);
});
test.after(async () => { await ctx?.stop(); });

const waitFor = async (fn, ms = 4000) => {
  for (let t = 0; t < ms; t += 50) { const v = fn(); if (v) return v; await sleep(50); }
  return null;
};

// ---------------------------------------------------------------- bot
test('bot: ishga tushganda getMe, deleteWebhook, menyu tugmasi, faqat /start buyrug\'i, long polling 25s', async () => {
  const calls = await waitFor(() => (ctx.tg.calls.some((c) => c.method === 'getUpdates') ? ctx.tg.calls : null));
  assert.ok(calls, 'getUpdates chaqirilmadi');
  const names = calls.map((c) => c.method);
  for (const m of ['getMe', 'deleteWebhook', 'setChatMenuButton', 'setMyCommands']) assert.ok(names.includes(m), m);
  assert.equal(calls.find((c) => c.method === 'setChatMenuButton').params.menu_button.text, '🧮 Matematika');
  assert.deepEqual(calls.find((c) => c.method === 'setMyCommands').params.commands.map((c) => c.command), ['start']);
  const gu = calls.find((c) => c.method === 'getUpdates').params;
  assert.equal(gu.timeout, 25);
  // guruh/kanal quizi uchun: kanal postlari, tugmalar va so'rovnoma javoblari ham keladi
  assert.deepEqual(gu.allowed_updates, ['message', 'my_chat_member', 'channel_post', 'callback_query', 'poll_answer', 'poll']);
});

test("bot: /start — o'quvchiga bitta tugma, adminga admin panel tugmasi ham; guruhda javob bermaydi", async () => {
  const before = ctx.tg.calls.length;
  ctx.tg.updates.push(
    { update_id: 1, message: { message_id: 1, chat: { id: 900, type: 'private' }, from: { id: 900 }, text: '/start' } },
    { update_id: 2, message: { message_id: 2, chat: { id: SUPER, type: 'private' }, from: { id: SUPER }, text: '/start' } },
    { update_id: 3, message: { message_id: 3, chat: { id: -100500, type: 'supergroup', title: 'Sinf guruhi' }, from: { id: 900 }, text: '/start' } },
  );
  const sends = await waitFor(() => { const s = ctx.tg.calls.slice(before).filter((c) => c.method === 'sendMessage'); return s.length >= 2 ? s : null; });
  assert.ok(sends, 'sendMessage kelmadi');
  await sleep(300);
  const all = ctx.tg.calls.slice(before).filter((c) => c.method === 'sendMessage');
  assert.equal(all.length, 2, 'guruhga xabar yuborilmasligi kerak');
  const stu = all.find((c) => c.params.chat_id === 900).params, adm = all.find((c) => c.params.chat_id === SUPER).params;
  assert.match(stu.text, /MATEMATIKA OLAMIGA XUSH KELIBSIZ/);
  assert.deepEqual(stu.reply_markup.inline_keyboard.flat().map((b) => b.text), ['🚀 MATEMATIKANI BOSHLASH']);
  assert.equal(stu.reply_markup.inline_keyboard[0][0].web_app.url, 'https://math.example.test/');
  assert.deepEqual(adm.reply_markup.inline_keyboard.flat().map((b) => b.text), ['🚀 MATEMATIKANI BOSHLASH', '⚙️ ADMIN PANEL']);
  // Guruh eslab qolinadi (yopiq guruhni tanlash uchun)
  const st = await A.call('GET', '/api/admin/settings');
  assert.ok(st.groups.some((g) => g.chat_id === -100500));
});

// ---------------------------------------------------------------- kirish va xavfsizlik
test("auth: noto'g'ri imzo va eskirgan initData rad etiladi, token frontendga chiqmaydi", async () => {
  const bad = ctx.initData({ id: 5 }, { token: '999:wrong' });
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: bad }, ip: '10.2.0.1' })).status, 401);
  const old = ctx.initData({ id: 5 }, { authDate: Math.floor(Date.now() / 1000) - 25 * 3600 });
  const r = await ctx.req('POST', '/api/tg-login', { body: { initData: old }, ip: '10.2.0.1' });
  assert.equal(r.status, 401);
  assert.match(r.data.error, /eskirgan/);
  const cfg = await ctx.req('GET', '/api/config');
  assert.equal(JSON.stringify(cfg.data).includes(BOT_TOKEN), false);
  assert.equal(cfg.data.dev_login, false, 'production/test rejimida dev-login yopiq');
  assert.equal((await ctx.req('POST', '/api/dev-login', { body: { tg_id: 1 } })).status, 404);
});

test("auth: platforma sozlanmagan (guruh yo'q) — o'quvchi kira olmaydi, superadmin kiradi", async () => {
  const r = await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 700 }) }, ip: '10.3.0.1' });
  assert.equal(r.status, 403);
  const me = await ctx.req('GET', '/api/me', { token: sup });
  assert.equal(me.status, 200);
});

test("access: yopiq guruh — a'zo kiradi, a'zo bo'lmagan kirmaydi, Telegram xatosida yangi foydalanuvchi kutadi; ruxsat ro'yxati", async () => {
  await A.call('PUT', '/api/admin/settings', { open_access: false, group_id: -100500, allow_tg_ids: '777' });
  ctx.tg.members[701] = 'member';
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 701 }) }, ip: '10.3.1.1' })).status, 200);
  ctx.tg.members[702] = 'left';
  const no = await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 702 }) }, ip: '10.3.1.2' });
  assert.equal(no.status, 403);
  assert.match(no.data.error, /guruh/);
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 777 }) }, ip: '10.3.1.3' })).status, 200, "ruxsat ro'yxatidagi ustoz");
  ctx.tg.memberError = true;
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 703 }) }, ip: '10.3.1.4' })).status, 503, 'yangi foydalanuvchi — tasdiqlab bo\'lmadi');
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 701 }) }, ip: '10.3.1.1' })).status, 200, "yaqinda a'zoligi tasdiqlangan — bloklanmaydi");
  ctx.tg.memberError = false;
  await A.call('PUT', '/api/admin/settings', { open_access: true });
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 702 }) }, ip: '10.3.1.2' })).status, 200, 'hamma uchun ochiq');
});

test('security: CSRF (begona Origin), faqat JSON, xavfsizlik sarlavhalari', async () => {
  const evil = await ctx.req('POST', '/api/admin/topics', { token: sup, body: { grade: 1, title: 'X mavzu' }, headers: { Origin: 'https://evil.example' } });
  assert.equal(evil.status, 403);
  const form = await ctx.req('POST', '/api/admin/topics', { token: sup, body: 'grade=1&title=XX', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  assert.equal(form.status, 415);
  const page = await ctx.req('GET', '/', { raw: true });
  const csp = page.headers.get('content-security-policy');
  assert.ok(csp && /script-src[^;]*'self'/.test(csp) && !/script-src[^;]*'unsafe-inline'/.test(csp), csp);
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  const html = await page.text();
  assert.equal(html.includes(BOT_TOKEN), false);
});

test("roles: o'quvchi admin API ga kira olmaydi (sessiya bekor qilinadi), tokensiz so'rov 401", async () => {
  const stu = await ctx.login(810);
  assert.equal((await ctx.req('GET', '/api/admin/overview')).status, 401);
  const r = await ctx.req('GET', '/api/admin/overview', { token: stu });
  assert.equal(r.status, 401);
  assert.equal((await ctx.req('GET', '/api/me', { token: stu })).status, 401, 'sessiya bekor qilingan');
  assert.equal((await ctx.req('GET', '/api/me', { token: 'a'.repeat(64) })).status, 401, 'soxta token');
});

test("roles: SUPERADMIN o'zini o'chira/tushira olmaydi; o'chirilgan admin sessiyasi darhol bekor bo'ladi", async () => {
  assert.equal((await ctx.req('DELETE', '/api/admin/admins/' + SUPER, { token: sup })).status, 403);
  assert.equal((await ctx.req('PATCH', '/api/admin/admins/' + SUPER, { token: sup, body: { role: 'admin' } })).status, 403);
  await A.call('POST', '/api/admin/admins', { tg_id: 222, role: 'admin', name: 'Yordamchi' });
  const adm = await ctx.login(222);
  assert.equal((await ctx.req('GET', '/api/admin/overview', { token: adm })).status, 200);
  assert.equal((await ctx.req('PUT', '/api/admin/settings', { token: adm, body: { maintenance: true } })).status, 403, 'oddiy admin sozlamani o\'zgartira olmaydi');
  assert.equal((await ctx.req('GET', '/api/admin/backups', { token: adm })).status, 403);
  await A.call('DELETE', '/api/admin/admins/222');
  assert.equal((await ctx.req('GET', '/api/admin/overview', { token: adm })).status, 401);
});

test('validation: noto\'g\'ri maydonlar 400 bilan rad etiladi', async () => {
  for (const body of [{ title: 'T', grade: 3, question_count: 10, time_limit_sec: 600 }, { title: 'Test', grade: 9, question_count: 10, time_limit_sec: 600 },
    { title: 'Test', grade: 3, question_count: 0, time_limit_sec: 600 }, { title: 'Test', grade: 3, question_count: 10, time_limit_sec: 5 }]) {
    assert.equal((await ctx.req('POST', '/api/admin/tests', { token: sup, body })).status, 400, JSON.stringify(body));
  }
  assert.equal((await ctx.req('GET', "/api/admin/students?q=' OR 1=1 --", { token: sup })).status, 200, 'SQL injeksiya oddiy matn sifatida');
  const big = await ctx.req('POST', '/api/me/grade', { token: sup, body: { grade: 3, pad: 'x'.repeat(40000) } });
  assert.equal(big.status, 413);
});

// ---------------------------------------------------------------- test mexanizmi
test('admin: test yaratiladi qoralama holatida, tasdiqlangan savolsiz faollashmaydi', async () => {
  T.topic = await A.topic(3);
  T.test = await A.test({ title: 'Nazorat 1', grade: 3, status: 'active', question_count: 6 });
  assert.equal(T.test.status, 'draft');
  const r = await ctx.req('PATCH', '/api/admin/tests/' + T.test.id, { token: sup, body: { status: 'active' } });
  assert.equal(r.status, 400);
});

test("admin: 6 turdagi savol qo'lda kiritiladi (sinf + mavzu + test majburiy)", async () => {
  const base = { grade: 3, topic_id: T.topic.id, test_ids: [T.test.id], active: true };
  // test biriktirilmasa — rad
  assert.equal((await ctx.req('POST', '/api/admin/questions', { token: sup, body: { ...base, test_ids: [], kind: 'number', text: 'S', answers: ['1'] } })).status, 400);
  // boshqa sinf testi — rad
  const t4 = await A.test({ title: 'To\'rtinchi', grade: 4 });
  assert.equal((await ctx.req('POST', '/api/admin/questions', { token: sup, body: { ...base, test_ids: [t4.id], kind: 'number', text: 'S', answers: ['1'] } })).status, 400);
  T.q = {};
  T.q.mcq = await A.question({ ...base, kind: 'mcq', text: '125 + 8 × 9 = ?', options: ['197', '1197', '207', '187'], correct: 0, difficulty: 1 });
  T.q.number = await A.question({ ...base, kind: 'number', text: 'Tomoni 6 sm kvadrat perimetri?', answers: ['24'], unit: 'sm', difficulty: 2 });
  T.q.expr = await A.question({ ...base, kind: 'expression', text: '', expr: '36 : 4 + 5 × 3', answers: ['24'], difficulty: 2 });
  T.q.seq = await A.question({ ...base, kind: 'sequence', text: 'Davom ettiring', items: '3; 6; 12; ?; 48', answers: ['24'], difficulty: 1 });
  T.q.match = await A.question({ ...base, kind: 'match', text: 'Moslang', pairs: [{ left: '1 m', right: '100 sm' }, { left: '1 kg', right: '1000 g' }, { left: '1 soat', right: '60 daqiqa' }], difficulty: 3 });
  T.q.cmp = await A.question({ ...base, kind: 'compare', text: '', left: '7 × 8', right: '54', sign: '>', difficulty: 1 });
  T.q.draft = await A.question({ ...base, active: false, kind: 'number', text: 'Qoralama savol', answers: ['1'] });
  assert.equal(T.q.draft.active, false);
  assert.equal(T.q.mcq.active, true);
  await A.activate(T.test.id);
});

test("student: sinf bir marta tanlanadi; keyin faqat admin o'zgartiradi", async () => {
  T.stu = await ctx.login(1001, { first_name: 'Ali', last_name: 'Valiyev', username: 'ali' });
  assert.equal((await ctx.req('GET', '/api/tests', { token: T.stu })).status, 428);
  assert.equal((await ctx.req('POST', '/api/me/grade', { token: T.stu, body: { grade: 3 } })).status, 200);
  assert.equal((await ctx.req('POST', '/api/me/grade', { token: T.stu, body: { grade: 4 } })).status, 403);
  const list = (await ctx.req('GET', '/api/tests', { token: T.stu })).data;
  assert.ok(list.some((t) => t.id === T.test.id && t.n === 6), 'faqat tasdiqlangan 6 savol');
});

const SECRET_KEYS = ['answer', 'answers', 'index', 'values', 'sign', 'correct', 'solution', 'explanation', 'steps'];

test("engine: test davomida to'g'ri javoblar frontendga yuborilmaydi, qoralama savol berilmaydi", async () => {
  const st = await ctx.req('POST', `/api/tests/${T.test.id}/start`, { token: T.stu, body: {} });
  T.att = st.data.attempt_id;
  const s = (await ctx.req('GET', '/api/attempts/' + T.att, { token: T.stu })).data;
  assert.equal(s.questions.length, 6);
  for (const q of s.questions) for (const k of SECRET_KEYS) assert.equal(k in q, false, `${q.kind}: ${k}`);
  assert.equal(s.questions.some((q) => q.text === 'Qoralama savol'), false);
  assert.equal((await ctx.req('GET', `/api/attempts/${T.att}/result`, { token: T.stu })).status, 409, 'natija test tugamaguncha yopiq');
  T.state = s;
  // Boshqa o'quvchi bu urinishni ko'ra olmaydi
  const other = await ctx.login(1002);
  await ctx.req('POST', '/api/me/grade', { token: other, body: { grade: 3 } });
  assert.equal((await ctx.req('GET', '/api/attempts/' + T.att, { token: other })).status, 404);
});

test('engine: javoblar serverda tekshiriladi — ball, foiz, baho, yulduz, XP', async () => {
  const put = (pos, answer) => ctx.req('PUT', `/api/attempts/${T.att}/answers/${pos}`, { token: T.stu, body: { answer } });
  for (const q of T.state.questions) {
    let ans;
    if (q.kind === 'mcq') ans = q.options.indexOf('197');
    if (q.kind === 'number') ans = '24 sm';
    if (q.kind === 'expression') ans = '25'; // ataylab xato
    if (q.kind === 'sequence') ans = ['24'];
    if (q.kind === 'match') ans = q.left.map((l) => q.right.indexOf({ '1 m': '100 sm', '1 kg': '1000 g', '1 soat': '60 daqiqa' }[l]));
    if (q.kind === 'compare') ans = '>';
    const r = await put(q.pos, ans);
    assert.equal(r.status, 200, `${q.kind} ${JSON.stringify(r.data)}`);
  }
  const cmpPos = T.state.questions.find((q) => q.kind === 'compare').pos;
  assert.equal((await put(cmpPos, 'buzuq')).status, 400, "noto'g'ri formatdagi javob");
  assert.equal((await put(99, 1)).status, 400);
  const fin = await ctx.req('POST', `/api/attempts/${T.att}/finish`, { token: T.stu, body: {} });
  assert.equal(fin.status, 200);
  const res = (await ctx.req('GET', `/api/attempts/${T.att}/result`, { token: T.stu })).data;
  assert.equal(res.correct, 5);
  assert.equal(res.wrong, 1);
  assert.equal(res.total, 6);
  assert.equal(Math.round(res.percent), 83);
  assert.equal(res.score, 10 + 20 + 10 + 30 + 10, 'murakkablik × 10');
  assert.equal(res.mark, 4);
  assert.equal(res.stars, 2);
  assert.equal(res.xp, Math.round(80 / 2) + 10);
  const wrong = res.review.find((r) => !r.correct);
  assert.equal(wrong.kind, 'expression');
  assert.equal(wrong.correct_text, '24');
  // Yakunlangandan keyin javob o'zgartirib bo'lmaydi
  assert.equal((await put(0, 1)).status, 409);
  const me = (await ctx.req('GET', '/api/me', { token: T.stu })).data;
  assert.equal(me.xp, fin.data.xpTotal, 'test XP + yutuqlar XP');
  assert.ok(fin.data.achievements.some((a) => a.code === 'first_test'));
  T.xp = me.xp;
});

test('engine: takroriy urinishda yulduz va ball faqat eng yaxshi natija bo\'yicha qo\'shiladi', async () => {
  const st = await ctx.req('POST', `/api/tests/${T.test.id}/start`, { token: T.stu, body: {} });
  await ctx.req('POST', `/api/attempts/${st.data.attempt_id}/finish`, { token: T.stu, body: {} });
  const me = (await ctx.req('GET', '/api/me', { token: T.stu })).data;
  assert.equal(me.stars, 2);
  assert.equal(me.score, 80);
});

test("engine: reyting — o'quvchi faqat ism va ballni ko'radi, boshqalarning ID si chiqmaydi", async () => {
  const lb = (await ctx.req('GET', '/api/leaderboard?type=all', { token: T.stu })).data;
  assert.equal(lb.top[0].name, 'Ali V.');
  assert.equal(lb.top[0].me, true);
  assert.equal('id' in lb.top[0] || 'tg_id' in lb.top[0], false);
});

// ---------------------------------------------------------------- admin amallari
test("admin: savolni tahrirlash, faolsizlantirish (o'quvchidan yashirinadi), o'chirish", async () => {
  const ed = await A.call('GET', '/api/admin/questions/' + T.q.number.id);
  assert.deepEqual(ed.answers, ['24']);
  assert.deepEqual(ed.test_ids, [T.test.id]);
  await A.call('PUT', '/api/admin/questions/' + T.q.number.id, { ...ed, text: 'Kvadrat perimetri (tahrirlandi)?' });
  const r = await A.call('POST', '/api/admin/questions/status', { ids: [T.q.number.id, T.q.cmp.id], active: false });
  assert.equal(r.changed, 2);
  const list = (await ctx.req('GET', '/api/tests', { token: T.stu })).data;
  assert.equal(list.find((t) => t.id === T.test.id).n, 4);
  await A.call('POST', '/api/admin/questions/status', { ids: [T.q.number.id, T.q.cmp.id], active: true });
  await A.call('DELETE', '/api/admin/questions/' + T.q.draft.id);
  assert.equal((await ctx.req('GET', '/api/admin/questions/' + T.q.draft.id, { token: sup })).status, 404);
  // Eski natija tahlili savol o'chirilgandan keyin ham saqlanadi (snapshot)
  assert.equal((await ctx.req('GET', `/api/attempts/${T.att}/result`, { token: T.stu })).status, 200);
});

test("admin: savoli bor mavzuni o'chirib bo'lmaydi; savolning oxirgi testidan ajratib bo'lmaydi", async () => {
  assert.equal((await ctx.req('DELETE', '/api/admin/topics/' + T.topic.id, { token: sup })).status, 400);
  assert.equal((await ctx.req('DELETE', `/api/admin/tests/${T.test.id}/questions/${T.q.mcq.id}`, { token: sup })).status, 400);
});

test("admin: o'quvchini qidirish, sinfini o'zgartirish, XP qo'shish, bloklash", async () => {
  const found = await A.call('GET', '/api/admin/students?q=1001');
  assert.equal(found.rows.length, 1);
  const id = found.rows[0].id;
  assert.equal((await A.call('GET', '/api/admin/students?q=Ali')).rows[0].id, id);
  assert.equal('phone' in found.rows[0], false, 'telefon raqami yig\'ilmaydi');
  const before = (await ctx.req('GET', '/api/me', { token: T.stu })).data.xp;
  await A.call('POST', `/api/admin/students/${id}/xp`, { amount: 30, reason: 'Olimpiada' });
  await A.call('PATCH', '/api/admin/students/' + id, { blocked: true });
  assert.equal((await ctx.req('GET', '/api/me', { token: T.stu })).status, 401);
  assert.equal((await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 1001 }) }, ip: '10.4.0.1' })).status, 403);
  await A.call('PATCH', '/api/admin/students/' + id, { blocked: false, grade: 3 });
  T.stu = await ctx.login(1001, { first_name: 'Ali', last_name: 'Valiyev' });
  T.xp = before + 30;
  assert.equal((await ctx.req('GET', '/api/me', { token: T.stu })).data.xp, T.xp);
});

test('admin: CSV import — avval tekshiruv, keyin qoralama sifatida saqlash', async () => {
  const rows = [['sinf', 'mavzu', 'test', 'tur', 'savol', 'A', 'B', 'C', 'D', 'E', 'F', 'javob', 'qoshimcha', 'murakkablik', 'izoh', 'yechim', 'rasm'],
    ['3', T.topic.title, 'Nazorat 1', 'mcq', '2 + 2 = ?', '3', '4', '5', '', '', '', 'B', '', '1', '', '2+2=4', ''],
    ['3', T.topic.title, 'Nazorat 1', 'compare', 'Taqqoslang', '', '', '', '', '', '', '<', '3|5', '1', '', '', ''],
    ['3', 'Bunday mavzu yoq', 'Nazorat 1', 'number', 'Xato qator', '', '', '', '', '', '', '5', '', '1', '', '', '']];
  const file = 'data:text/csv;base64,' + Buffer.from(S.toCsv(rows)).toString('base64');
  const p = await A.call('POST', '/api/admin/questions/import/preview', { name: 'q.csv', file });
  assert.equal(p.valid, 2);
  assert.equal(p.invalid, 1);
  assert.match(p.rows.find((r) => !r.ok).error, /Mavzu topilmadi/);
  assert.equal((await ctx.req('POST', '/api/admin/questions/import/commit', { token: sup, body: { name: 'q.csv', file } })).status, 400, 'xato bor — tasdiqsiz saqlanmaydi');
  const c = await A.call('POST', '/api/admin/questions/import/commit', { name: 'q.csv', file, skip_invalid: true });
  assert.equal(c.imported, 2);
  const drafts = await A.call('GET', '/api/admin/questions?status=draft&grade=3');
  assert.ok(c.ids.every((id) => drafts.rows.some((r) => r.id === id)), 'import qilinganlar qoralama');
});

test('admin: Excel eksport va shablon yuklab olinadi (vaqtinchalik havola)', async () => {
  const { url } = await A.call('POST', '/api/admin/questions/export', { format: 'xlsx', grade: 3 });
  const r = await ctx.req('GET', url, { raw: true });
  assert.equal(r.status, 200);
  const sheet = S.parseXlsx(Buffer.from(await r.arrayBuffer()));
  assert.equal(sheet[0][0], 'sinf');
  assert.ok(sheet.some((row) => row.includes('125 + 8 × 9 = ?')));
  assert.equal((await ctx.req('GET', url.replace(/dl\/[^/]+/, 'dl/' + 'x'.repeat(32)), { raw: true })).status, 404, 'soxta havola ishlamaydi');
  const tpl = await A.call('POST', '/api/admin/questions/template', { format: 'csv' });
  const text = await (await ctx.req('GET', tpl.url, { raw: true })).text();
  assert.equal(text.replace(/^﻿/, '').trim().split(/\r?\n/).length, 1, "shablonda faqat sarlavha (namuna savol yo'q)");
});

test('admin: hisobotlar (sinf / mavzu / o\'quvchi), dashboard, audit jurnali', async () => {
  for (const by of ['grade', 'topic', 'student']) {
    const r = await A.call('GET', `/api/admin/reports?by=${by}&period=week`);
    assert.ok(r.columns.length && Array.isArray(r.rows) && r.text.includes('PRESIDENT SCHOOL MATHEMATICS'), by);
  }
  const st = await A.call('GET', '/api/admin/reports?by=student&period=month&grade=3');
  assert.equal(st.rows[0][1], 'Ali V.');
  const o = await A.call('GET', '/api/admin/overview');
  assert.ok(o.students >= 2 && o.questions >= 6 && o.activity.length === 14);
  const audit = await A.call('GET', '/api/admin/audit');
  for (const a of ['question.create', 'question.import', 'student.update', 'admin.remove', 'settings.update']) assert.ok(audit.some((x) => x.action === a), a);
});

// ---------------------------------------------------------------- zaxira, tiklash, qayta ishga tushirish
test("backup: yaratish → o'zgartirish → tiklash; tiklangan baza haqiqiy", async () => {
  const { name } = await A.call('POST', '/api/admin/backups', {});
  assert.match(name, /^manual-.*\.db$/);
  const extra = await A.call('POST', '/api/admin/topics', { grade: 2, title: 'Zaxiradan keyingi mavzu' });
  await A.call('POST', '/api/admin/backups/restore', { name });
  const topics = await A.call('GET', '/api/admin/topics?grade=2');
  assert.equal(topics.some((t) => t.id === extra.id), false);
  const list = await A.call('GET', '/api/admin/backups');
  assert.ok(list.some((b) => b.name.startsWith('pre-restore')), 'tiklashdan oldingi xavfsizlik nusxasi');
  const bad = await ctx.req('POST', '/api/admin/backups/restore', { token: sup, body: { file: 'data:application/octet-stream;base64,' + Buffer.from('not a database').toString('base64') } });
  assert.equal(bad.status, 400);
  assert.equal((await ctx.req('GET', '/api/me', { token: T.stu })).status, 200, 'baza ishlashda davom etadi');
});

test("restart: server qayta ishga tushganda ma'lumotlar va sessiyalar saqlanadi, bot qayta ulanadi", async () => {
  ctx.tg.calls.length = 0;
  await ctx.restart();
  const me = await ctx.req('GET', '/api/me', { token: T.stu });
  assert.equal(me.status, 200);
  assert.equal(me.data.xp, T.xp);
  const res = await ctx.req('GET', `/api/attempts/${T.att}/result`, { token: T.stu });
  assert.equal(res.data.correct, 5);
  assert.ok(await waitFor(() => ctx.tg.calls.some((c) => c.method === 'getUpdates')), 'bot polling qayta boshlandi');
});

test('security: login urinishlari cheklangan (brute-force himoyasi)', async () => {
  let last;
  for (let i = 0; i < 25; i++) last = await ctx.req('POST', '/api/tg-login', { body: { initData: 'user=1&hash=' + 'a'.repeat(64) }, ip: '10.66.0.1' });
  assert.equal(last.status, 429);
  const ok = await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id: 1001 }) }, ip: '10.66.0.1' });
  assert.equal(ok.status, 429, 'bloklangan IP dan hatto to\'g\'ri imzo ham vaqtincha qabul qilinmaydi');
});

test('security: BOT_TOKEN server loglariga yozilmagan', () => {
  assert.equal(ctx.logs.includes(BOT_TOKEN), false);
  assert.equal(ctx.logs.includes(BOT_TOKEN.split(':')[1]), false);
});
