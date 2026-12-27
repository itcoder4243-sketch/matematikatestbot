// Telegram bot — Mini App uchun kirish eshigi va guruh/kanallardagi quiz. Long polling (webhook o'chiriladi).
// Shaxsiy chatda faqat foydalanuvchining o'z /start yoki /admin buyrug'iga javob beradi. Guruh va kanalga faqat
// platforma admini /quiz bilan (yoki admin paneldan) boshlagan quizni yozadi — o'zicha hech kimga xabar yubormaydi.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const config = require('../config');
const { tg } = require('./telegram-api');
const { run, get } = require('../database/db');
const quiz = require('./quiz');
const subscription = require('../services/subscription');
const access = require('../services/access');

const START_TEXT = `🧮 MATEMATIKA OLAMIGA XUSH KELIBSIZ!

Bu yerda siz:
⭐ Matematik bilimlaringizni sinaysiz.
🏆 Reytingda yuqorilaysiz.
🎯 Qiziqarli topshiriqlarni bajarasiz.
🚀 Prezident maktabiga tayyorgarlik ko'rasiz.`;

const state = { running: false, username: null, id: null, last_error: null, last_ok: null, polling: false, lock: null, stopped: false };
quiz.ctl.botName = () => state.username;
const botId = () => state.id;
const status = () => ({ username: state.username, running: state.running, polling: state.polling, last_error: state.last_error, last_ok: state.last_ok, configured: !!config.botToken, app_url: config.appUrl || null });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const miniUrl = (p = '/') => config.appUrl + p;
const httpsApp = () => /^https:\/\//.test(config.appUrl);

// ---------------------------------------------------------------- bitta token — bitta polling jarayoni
// Bir xil diskdagi ikkinchi jarayon (masalan, eski deploy hali o'chmagan) lock fayli tufayli polling qilmaydi.
// Boshqa serverdagi jarayon bo'lsa, Telegram 409 Conflict qaytaradi — biz kutib turamiz.
const LOCK = () => path.join(config.dataDir, 'bot.lock');
const LOCK_STALE = 90e3;

function acquireLock() {
  try {
    const cur = JSON.parse(fs.readFileSync(LOCK(), 'utf8'));
    const alive = (() => { try { process.kill(cur.pid, 0); return true; } catch { return false; } })();
    if (cur.pid !== process.pid && cur.host === os.hostname() && alive && Date.now() - cur.t < LOCK_STALE) return false;
  } catch { /* lock yo'q yoki buzuq */ }
  fs.writeFileSync(LOCK(), JSON.stringify({ pid: process.pid, host: os.hostname(), t: Date.now() }));
  return true;
}
function heartbeat() { try { fs.writeFileSync(LOCK(), JSON.stringify({ pid: process.pid, host: os.hostname(), t: Date.now() })); } catch { /* disk */ } }
function releaseLock() {
  try { const cur = JSON.parse(fs.readFileSync(LOCK(), 'utf8')); if (cur.pid === process.pid) fs.unlinkSync(LOCK()); } catch { /* yo'q */ }
}

// ---------------------------------------------------------------- yangilanishlar
function rememberChat(chat, botStatus) {
  if (!chat || !['group', 'supergroup', 'channel'].includes(chat.type)) return;
  run(`INSERT INTO telegram_groups(chat_id, title, type, bot_status, updated_at) VALUES(?,?,?,?,?)
    ON CONFLICT(chat_id) DO UPDATE SET title=excluded.title, type=excluded.type, bot_status=COALESCE(excluded.bot_status, bot_status), updated_at=excluded.updated_at`,
  chat.id, String(chat.title || '').slice(0, 200), chat.type, botStatus || null, Date.now());
}

// ---------------------------------------------------------------- majburiy obuna
const SUB_TEXT = "🔔 Testlarni ishlash uchun avval quyidagi kanal va guruhlarga obuna bo'ling.\n\nObuna bo'lgach, «✅ Tekshirish» tugmasini bosing 👇";
function subKeyboard(missing) {
  const rows = missing.map((c) => [{ text: `${c.type === 'channel' ? '📢' : '👥'} ${subscription.name(c)}`, url: c.url }]);
  if (subscription.instagram()) rows.push([{ text: `📸 ${subscription.igLabel()}`, url: subscription.instagram() }]);
  rows.push([{ text: '✅ Tekshirish', callback_data: 'sub:check' }]);
  return { inline_keyboard: rows };
}
const startKeyboard = (isAdmin) => ({ inline_keyboard: [[{ text: '🚀 MATEMATIKANI BOSHLASH', web_app: { url: miniUrl('/') } }],
  ...(isAdmin ? [[{ text: '⚙️ ADMIN PANEL', web_app: { url: miniUrl('/admin') } }]] : [])] });

// «✅ Tekshirish»: hammasiga obuna bo'lsa — Mini App tugmasi ochiladi, bo'lmasa qaysilari qolgani aytiladi
async function onSubCheck(c) {
  const answer = (text, alert) => tg('answerCallbackQuery', { callback_query_id: c.id, text, show_alert: !!alert }).catch(() => {});
  const s = await subscription.check(c.from.id, { fresh: true });
  const where = { chat_id: c.message.chat.id, message_id: c.message.message_id };
  if (!s.ok) {
    await tg('editMessageReplyMarkup', { ...where, reply_markup: subKeyboard(s.missing) }).catch(() => {});
    return answer(`❌ Hali obuna bo'lmadingiz: ${s.missing.map(subscription.name).join(', ')}`, true);
  }
  await tg('editMessageText', { ...where, text: `✅ Rahmat! Obuna tasdiqlandi.\n\n${START_TEXT}`, reply_markup: startKeyboard(!!get('SELECT 1 FROM admins WHERE tg_id=?', c.from.id)) }).catch(() => {});
  return answer('✅ Obuna tasdiqlandi!');
}

async function onUpdate(u) {
  if (u.my_chat_member) rememberChat(u.my_chat_member.chat, u.my_chat_member.new_chat_member?.status);
  if (u.callback_query?.data === 'sub:check' && u.callback_query.message) return onSubCheck(u.callback_query);
  if (u.callback_query) return quiz.onCallback(u.callback_query);
  const m = u.message || u.channel_post;
  if (!m) return;
  if (m.migrate_to_chat_id) { // oddiy guruh supergroupga aylandi — ID o'zgaradi
    const settings = require('../services/settings');
    if (String(settings.get('group_id')) === String(m.chat.id)) settings.update({ group_id: m.migrate_to_chat_id });
    return;
  }
  rememberChat(m.chat);
  if (await quiz.onCommand(m)) return;
  if (m.chat.type !== 'private' || !/^\/(start|admin)(@\w+)?(\s|$)/.test(m.text || '')) return;
  const isAdmin = !!get('SELECT 1 FROM admins WHERE tg_id=?', m.from?.id);
  const isAdminCmd = /^\/admin/.test(m.text);
  if (!httpsApp()) {
    await tg('sendMessage', { chat_id: m.chat.id, text: START_TEXT + '\n\n⚙️ Platforma hali sozlanmoqda. Tez orada ochiladi!' });
    return;
  }
  if (!isAdmin && !access.isPrivileged(m.from?.id)) {
    const s = await subscription.check(m.from.id, { fresh: true });
    if (!s.ok) { await tg('sendMessage', { chat_id: m.chat.id, text: SUB_TEXT, reply_markup: subKeyboard(s.missing) }); return; }
  }
  const kb = [];
  if (!isAdminCmd || !isAdmin) kb.push([{ text: '🚀 MATEMATIKANI BOSHLASH', web_app: { url: miniUrl('/') } }]);
  if (isAdmin) kb.push([{ text: '⚙️ ADMIN PANEL', web_app: { url: miniUrl('/admin') } }]);
  const text = isAdminCmd && !isAdmin ? START_TEXT + "\n\n🔒 Admin panel faqat adminlar uchun." : isAdminCmd ? '⚙️ Admin panelni ochish uchun tugmani bosing.' : START_TEXT;
  await tg('sendMessage', { chat_id: m.chat.id, text, reply_markup: { inline_keyboard: kb } });
}

async function setup() {
  const me = await tg('getMe');
  state.username = me.username;
  state.id = me.id;
  await tg('deleteWebhook', { drop_pending_updates: false });
  if (httpsApp()) {
    await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: '🧮 Matematika', web_app: { url: miniUrl('/') } } });
  } else {
    console.warn('[bot] APP_URL https emas — menyu tugmasi o\'rnatilmadi. Mini App faqat HTTPS orqali ishlaydi.');
  }
  await tg('setMyCommands', { commands: [{ command: 'start', description: 'Matematikani boshlash' }] });
  // Guruh/kanal adminlariga ko'rinadigan buyruqlar
  await tg('setMyCommands', { scope: { type: 'all_chat_administrators' }, commands: [
    { command: 'quiz', description: 'Matematik quizni boshlash' }, { command: 'stop', description: "Quizni to'xtatish va natijani chiqarish" }] }).catch(() => {});
  quiz.resume();
  console.log(`[bot] @${state.username} tayyor`);
}

async function loop() {
  let offset = 0, conflictLogged = false;
  while (!state.stopped) {
    if (!acquireLock()) {
      state.polling = false;
      if (!conflictLogged) { console.warn('[bot] boshqa jarayon allaqachon polling qilmoqda — kutyapman'); conflictLogged = true; }
      await sleep(30e3);
      continue;
    }
    try {
      state.polling = true;
      const ups = await tg('getUpdates', { offset, timeout: config.pollTimeoutSec, allowed_updates: ['message', 'my_chat_member', 'channel_post', 'callback_query'] }, (config.pollTimeoutSec + 15) * 1000);
      heartbeat();
      state.last_ok = Date.now(); conflictLogged = false;
      for (const u of ups) {
        offset = u.update_id + 1;
        await onUpdate(u).catch((e) => console.error('[bot] update:', e.message));
      }
    } catch (e) {
      state.last_error = { at: Date.now(), message: e.message };
      if (e.code === 409) {
        state.polling = false;
        if (!conflictLogged) { console.warn('[bot] 409: shu token bilan boshqa joyda polling ishlayapti'); conflictLogged = true; }
        await sleep(30e3);
      } else {
        console.error('[bot]', e.message);
        // tarmoq uzilishi (code 0) — tez qayta ulanamiz, quiz tugmalari kechikmasin; boshqa xatoda 5 soniya
        await sleep(e.code === 0 ? 1000 : 5000);
      }
    }
  }
}

async function start() {
  if (!config.botToken) { console.log('[bot] BOT_TOKEN berilmagan — bot ishga tushmadi'); return; }
  state.running = true;
  for (;;) { // getMe/sozlash muvaffaqiyatsiz bo'lsa — 5 soniyadan so'ng qayta
    if (state.stopped) return;
    try { await setup(); break; } catch (e) {
      state.last_error = { at: Date.now(), message: e.message };
      console.error('[bot] sozlash:', e.message);
      await sleep(5000);
    }
  }
  loop();
}

function stop() { state.stopped = true; releaseLock(); }

module.exports = { start, stop, status, onUpdate, botId, START_TEXT, SUB_TEXT };
