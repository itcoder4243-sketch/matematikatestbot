// Kirish: faqat Telegram Mini App orqali (initData imzosi serverda tekshiriladi).
'use strict';
const { route } = require('../api/router');
const config = require('../config');
const { get, run } = require('../database/db');
const { HttpError, bad } = require('../utils/http');
const { now } = require('../utils/time');
const { verifyInitData } = require('../auth/telegram');
const sessions = require('../auth/sessions');
const settings = require('../services/settings');
const access = require('../services/access');
const subscription = require('../services/subscription');
const admins = require('../services/admins');
const notifications = require('../services/notifications');
const { limited, LIMITS, recordFail, assertNotBlocked, clearFails } = require('../middleware/ratelimit');
const bot = require('../bot/bot');

const RECENT_MEMBER_MS = 7 * 24 * 3600e3;

function upsertUser(tu) {
  let u = get('SELECT * FROM users WHERE tg_id=?', tu.tg_id);
  if (!u) {
    const r = run('INSERT INTO users(tg_id, first_name, last_name, username, photo_url, created_at, last_seen_at) VALUES(?,?,?,?,?,?,?)',
      tu.tg_id, tu.first_name, tu.last_name, tu.username, tu.photo_url, now(), now());
    u = get('SELECT * FROM users WHERE id=?', r.lastInsertRowid);
    notifications.push(u.id, 'welcome', '🧮 Matematika olamiga xush kelibsiz!', "Testlarni ishlang, yulduzlar to'plang va reytingda yuqorilang!");
    return { user: u, isNew: true };
  }
  run('UPDATE users SET first_name=?, last_name=?, username=?, photo_url=COALESCE(?, photo_url) WHERE id=?',
    tu.first_name, tu.last_name, tu.username, tu.photo_url, u.id);
  return { user: get('SELECT * FROM users WHERE id=?', u.id), isNew: false };
}

async function admit(user, isNew) {
  if (user.blocked) throw new HttpError(403, 'Kirishingiz admin tomonidan vaqtincha cheklangan. Ustozingizga murojaat qiling.');
  if (admins.roleOf(user.tg_id)) return;
  if (settings.get('maintenance')) throw new HttpError(503, "Platformada texnik ishlar olib borilmoqda. Birozdan so'ng qayting!");
  const m = await access.membership(user.tg_id, { fresh: true });
  if (m === 'no') throw new HttpError(403, "Siz yopiq guruh a'zosi emassiz. Kirish uchun ustozingizdan guruhga qo'shishni so'rang.");
  if (m === 'no_group') throw new HttpError(403, 'Platforma hali sozlanmoqda. Ustozingiz tez orada kirishni ochadi.');
  // Telegram vaqtincha javob bermadi: yaqinda a'zoligi tasdiqlangan bo'lsa — asossiz bloklamaymiz
  if (m !== 'yes' && !(!isNew && user.tg_checked_at && now() - user.tg_checked_at < RECENT_MEMBER_MS)) {
    throw new HttpError(503, "Telegram bilan aloqa vaqtincha yo'q. Birozdan so'ng qayta urinib ko'ring.");
  }
  await requireSubscription(user);
  if (m === 'yes') run('UPDATE users SET tg_checked_at=? WHERE id=?', now(), user.id);
}

// Majburiy obuna: admin belgilagan kanal va guruhlarning hammasiga a'zo bo'lishi kerak
async function requireSubscription(user) {
  if (access.isPrivileged(user.tg_id)) return;
  const s = await subscription.check(user.tg_id, { fresh: true });
  if (s.ok) return;
  throw Object.assign(new HttpError(403, "Testlarni ishlash uchun quyidagi kanal va guruhlarga obuna bo'ling, so'ng «✅ Tekshirish» tugmasini bosing."),
    { reason: 'not_subscribed', data: subscription.payload(s.missing) });
}

function loginResponse(user, ip) {
  const s = sessions.create(user.id, ip);
  return { token: s.token, expires_at: s.expires_at, role: admins.roleOf(user.tg_id), needs_grade: !user.grade };
}

route('POST', '/api/tg-login', async ({ body, ip }) => {
  assertNotBlocked(ip);
  if (limited('login:' + ip, LIMITS.login)) throw new HttpError(429, "Juda ko'p urinish. Biroz kuting.");
  if (!config.botToken) throw new HttpError(503, 'Server sozlanmagan (BOT_TOKEN yo\'q)');
  const v = verifyInitData(body.initData, config.botToken);
  if (!v.ok) {
    recordFail(ip);
    throw new HttpError(401, v.reason === 'expired' ? "Sessiya eskirgan. Mini App'ni yopib, qaytadan oching." : "Telegram ma'lumoti tasdiqlanmadi. Ilovani bot orqali oching.");
  }
  clearFails(ip);
  const { user, isNew } = upsertUser(v.user);
  await admit(user, isNew);
  return loginResponse(user, ip);
}, { auth: 'none', body: 12e3 });

// Faqat lokal sinov (DEV_MODE=1 va NODE_ENV≠production): Telegram'siz brauzerda kirish
route('POST', '/api/dev-login', ({ body, ip }) => {
  if (!config.devMode) throw new HttpError(404, 'Topilmadi');
  const tgId = Number(body.tg_id);
  if (!Number.isSafeInteger(tgId) || tgId <= 0) bad('tg_id kerak');
  const { user } = upsertUser({ tg_id: tgId, first_name: String(body.first_name || 'Sinov').slice(0, 64), last_name: String(body.last_name || '').slice(0, 64), username: null, photo_url: null });
  if (user.blocked) throw new HttpError(403, 'Bloklangan');
  return loginResponse(user, ip);
}, { auth: 'none' });

// Mini App'dagi JavaScript xatolari (telefonda nima buzilganini ko'rish uchun). Faqat logga yoziladi, bazaga emas.
route('POST', '/api/client-error', ({ body, ip, req }) => {
  if (limited('ce:' + ip, [20, 60e3])) return { ok: false };
  const s = (v, n) => String(v ?? '').replace(/[\r\n]+/g, ' ').slice(0, n);
  console.warn(`[mijoz-xato] ${s(body.page, 60)} | ${s(body.message, 300)} | ${s(body.where, 200)} | tg=${s(body.tg, 20)} | ${s(req.headers['user-agent'], 160)}`);
  return { ok: true };
}, { auth: 'none', body: 4e3 });

route('POST', '/api/logout', ({ token }) => { sessions.revoke(token); return { ok: true }; }, { auth: 'session' });

route('GET', '/api/config', () => ({
  name: 'PRESIDENT SCHOOL MATHEMATICS',
  bot_username: bot.status().username,
  dev_login: config.devMode,
}), { auth: 'none' });
