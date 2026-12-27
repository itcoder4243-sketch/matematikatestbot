// Majburiy obuna: ro'yxatdagi hamma kanal va guruhlarga a'zo bo'lmagan o'quvchi kira olmaydi (Mini App va bot),
// «✅ Tekshirish» faqat haqiqatan obuna bo'lganda o'tkazadi.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, adminKit, SUPER } = require('./helpers');

let ctx, A;
test.before(async () => {
  ctx = await startServer();
  A = adminKit(ctx, await ctx.login(SUPER));
  await A.call('PUT', '/api/admin/settings', { open_access: true });
});
test.after(async () => { await ctx?.stop(); });

const CH = -100111, GR = -100222;
const until = async (fn, ms = 6000) => { for (let i = 0; i < ms / 50; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } throw new Error('kutilgan holat bo\'lmadi'); };
const calls = (method) => ctx.tg.calls.filter((c) => c.method === method);
let upd = 3000;
const push = (u) => ctx.tg.updates.push({ update_id: ++upd, ...u });
const tgLogin = (id) => ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id }) }, ip: '10.4.' + (id % 250) + '.1' });

test("admin kanallarni majburiy qiladi: bot admin bo'lishi shart, havola olinadi; Instagram havolasi tekshiriladi", async () => {
  ctx.tg.chatTypes = { [GR]: 'supergroup' };
  const r = await A.call('PUT', '/api/admin/subscription', { chats: [String(CH), String(GR), '@matem_kanal'], instagram_url: 'https://instagram.com/matem_uz' });
  assert.equal(r.required_chats.length, 3);
  assert.equal(r.required_chats[0].url, 'https://t.me/+inv100111', 'yopiq kanal — taklif havolasi');
  assert.equal(r.required_chats[2].url, 'https://t.me/matem_kanal', 'ochiq kanal — @username havolasi');
  assert.equal(r.required_chats[1].type, 'supergroup');

  ctx.tg.members['-100333:1'] = 'member'; // bot oddiy a'zo — tekshira olmaydi
  const bad = await ctx.req('PUT', '/api/admin/subscription', { token: await ctx.login(SUPER), body: { chats: ['-100333'] }, ip: '10.9.9.9' });
  assert.equal(bad.status, 400);
  assert.match(bad.data.error, /admin emas/);
  const ig = await ctx.req('PUT', '/api/admin/subscription', { token: await ctx.login(SUPER), body: { chats: [], instagram_url: 'https://evil.example/x' }, ip: '10.9.9.9' });
  assert.equal(ig.status, 400);

  // sinov uchun ikkita kanal qoldiramiz
  await A.call('PUT', '/api/admin/subscription', { chats: [String(CH), String(GR)], instagram_url: 'https://instagram.com/matem_uz' });
});

test("Mini App: obuna bo'lmagan o'quvchiga qolgan kanallar ro'yxati qaytadi; hammasiga obuna bo'lgach kiradi", async () => {
  const id = 6101;
  let r = await tgLogin(id);
  assert.equal(r.status, 403);
  assert.equal(r.data.reason, 'not_subscribed');
  assert.deepEqual(r.data.data.chats.map((c) => c.chat_id), [CH, GR]);
  assert.equal(r.data.data.instagram, 'https://instagram.com/matem_uz');

  ctx.tg.members[`${CH}:${id}`] = 'member';
  r = await tgLogin(id);
  assert.equal(r.status, 403);
  assert.deepEqual(r.data.data.chats.map((c) => c.chat_id), [GR], 'faqat qolgan guruh');

  ctx.tg.members[`${GR}:${id}`] = 'administrator';
  r = await tgLogin(id);
  assert.equal(r.status, 200, 'hammasiga obuna — kiradi');

  // admin obunasiz ham kiradi
  assert.equal((await tgLogin(SUPER)).status, 200);
});

test("bot: /start da kanallar va «Tekshirish» tugmasi; obunasiz bosilsa — ogohlantirish, obunadan keyin — Mini App tugmasi", async () => {
  const id = 6202;
  push({ message: { message_id: 1, chat: { id, type: 'private' }, from: { id, first_name: 'Ali' }, text: '/start' } });
  const m = await until(() => calls('sendMessage').find((c) => c.params.chat_id === id));
  assert.match(m.params.text, /obuna bo'ling/);
  const kb = m.params.reply_markup.inline_keyboard.flat();
  assert.deepEqual(kb.filter((b) => b.url).map((b) => b.url), ['https://t.me/+inv100111', 'https://t.me/+inv100222', 'https://instagram.com/matem_uz']);
  const check = kb.find((b) => b.callback_data === 'sub:check');
  assert.ok(check);
  assert.ok(!kb.some((b) => b.web_app), "Mini App tugmasi obunasiz ko'rinmaydi");

  const cb = (cid) => push({ callback_query: { id: cid, from: { id, first_name: 'Ali' }, data: 'sub:check', message: { message_id: 77, chat: { id, type: 'private' } } } });
  cb('s1');
  const warn = await until(() => calls('answerCallbackQuery').find((c) => c.params.callback_query_id === 's1'));
  assert.equal(warn.params.show_alert, true);
  assert.match(warn.params.text, /Hali obuna bo'lmadingiz/);

  ctx.tg.members[`${CH}:${id}`] = 'member';
  ctx.tg.members[`${GR}:${id}`] = 'member';
  cb('s2');
  const ok = await until(() => calls('editMessageText').find((c) => c.params.chat_id === id && /Obuna tasdiqlandi/.test(c.params.text)));
  assert.ok(ok.params.reply_markup.inline_keyboard.flat().some((b) => b.web_app), 'Mini App tugmasi chiqdi');
});

test("kirib turgan o'quvchi: kanaldan chiqsa test boshlanmaydi; admin yangi kanal qo'shsa — darhol obuna so'raladi", async () => {
  const id = 6404, ip = '10.4.44.1';
  ctx.tg.members[`${CH}:${id}`] = 'member';
  ctx.tg.members[`${GR}:${id}`] = 'member';
  const login = await tgLogin(id);
  assert.equal(login.status, 200);
  const token = login.data.token;
  const call = (method, path, body) => ctx.req(method, path, { token, body, ip });
  assert.equal((await call('POST', '/api/me/grade', { grade: 3 })).status, 200);

  // obuna joyida — mashq boshlanadi
  // sinov bazasida savol yo'q — muhimi, obuna to'sig'idan o'tadi (403 not_subscribed emas)
  const passes = async () => { const r = await call('POST', '/api/practice/quick', {}); return r.status !== 403 && r.data?.reason !== 'not_subscribed'; };
  assert.ok(await passes());

  // guruhdan chiqib ketdi: 30 daqiqa kutilmaydi, «Boshlash» bosilganda qolgan guruh so'raladi
  ctx.tg.members[`${GR}:${id}`] = 'left';
  for (const path of ['/api/practice/quick', '/api/practice/mistakes', '/api/daily/answer']) {
    const r = await call('POST', path, { answer: 1 });
    assert.equal(r.status, 403, path);
    assert.equal(r.data.reason, 'not_subscribed', path);
    assert.deepEqual(r.data.data.chats.map((c) => c.chat_id), [GR], path);
  }
  ctx.tg.members[`${GR}:${id}`] = 'member';
  assert.ok(await passes(), "qayta obuna bo'lgach — boshlanadi");

  // admin yangi kanal qo'shdi: kirib turgan o'quvchi keyingi so'rovdayoq to'xtatiladi (botni qayta /start qilmasa ham)
  const NEW = -100555;
  await A.call('PUT', '/api/admin/subscription', { chats: [String(CH), String(GR), String(NEW)], instagram_url: 'https://instagram.com/matem_uz' });
  const r = await call('GET', '/api/dashboard');
  assert.equal(r.status, 401);
  assert.equal(r.data.reason, 'not_subscribed');
  assert.deepEqual(r.data.data.chats.map((c) => c.chat_id), [NEW], 'faqat yangi kanal');

  ctx.tg.members[`${NEW}:${id}`] = 'member';
  assert.equal((await tgLogin(id)).status, 200, "yangi kanalga ham obuna bo'lgach — kiradi");
});

test("admin: t.me havola va nom qabul qilinadi, tugma nomi botda va Mini App'da chiqadi; Instagram havolasi tozalanadi", async () => {
  const token = await ctx.login(SUPER);
  const save = (body) => ctx.req('PUT', '/api/admin/subscription', { token, body, ip: '10.9.9.9' });
  let r = await save({ chats: [{ key: 'https://t.me/matem_kanal', label: '  Matematika   kanalimiz ' }, 'guruh_3sinf'], instagram_url: 'https://www.instagram.com/matem.uz/?igsh=abc123', instagram_label: 'Bizni kuzating' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.required_chats.map((c) => c.url), ['https://t.me/matem_kanal', 'https://t.me/guruh_3sinf']);
  assert.equal(r.data.required_chats[0].label, 'Matematika kanalimiz', "bo'shliqlar tozalanadi");
  assert.equal(r.data.required_chats[1].label, '', "nom berilmasa — bo'sh (Telegram nomi ishlatiladi)");
  assert.equal(r.data.instagram_url, 'https://instagram.com/matem.uz');

  assert.equal((await save({ chats: [], instagram_url: '@matem.uz' })).data.instagram_url, 'https://instagram.com/matem.uz', '@akkaunt ham bo\'ladi');
  const post = await save({ chats: [], instagram_url: 'https://instagram.com/p/Cxyz123/' });
  assert.equal(post.status, 400, 'post havolasi — profil emas');
  const invite = await save({ chats: ['https://t.me/+AbCdEf123'] });
  assert.equal(invite.status, 400);
  assert.match(invite.data.error, /taklif havolasi/);

  await save({ chats: [{ key: '@matem_kanal', label: 'Matematika kanalimiz' }], instagram_url: '@matem.uz', instagram_label: 'Bizni kuzating' });
  const id = 6505;
  const login = await tgLogin(id);
  assert.equal(login.status, 403);
  assert.deepEqual(login.data.data.chats.map((c) => c.title), ['Matematika kanalimiz'], "Mini App'da admin bergan nom");
  assert.equal(login.data.data.instagram_label, 'Bizni kuzating');

  push({ message: { message_id: 1, chat: { id, type: 'private' }, from: { id, first_name: 'Vali' }, text: '/start' } });
  const m = await until(() => calls('sendMessage').find((c) => c.params.chat_id === id));
  const texts = m.params.reply_markup.inline_keyboard.flat().map((b) => b.text);
  assert.deepEqual(texts, ['📢 Matematika kanalimiz', '📸 Bizni kuzating', '✅ Tekshirish']);

  const st = await A.call('GET', '/api/admin/settings');
  assert.match(st.sub_text, /obuna bo'ling/, "admin panel ko'rinishi uchun bot matni beriladi");
});

test("majburiy obuna o'chirilsa — hamma yana kira oladi", async () => {
  await A.call('PUT', '/api/admin/subscription', { chats: [], instagram_url: '' });
  assert.equal((await tgLogin(6303)).status, 200);
});
