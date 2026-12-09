// Kirish ruxsati: "Hamma uchun ochiq" yoki faqat yopiq Telegram guruh a'zolari.
// Adminlar va ruxsat ro'yxatidagi ustozlar guruhsiz ham kiradi.
'use strict';
const settings = require('./settings');
const admins = require('./admins');
const { tg } = require('../bot/telegram-api');
const { now } = require('../utils/time');

const RECHECK_MS = 30 * 60e3;      // kirgan foydalanuvchi a'zoligi har 30 daqiqada qayta tekshiriladi
const cache = new Map();           // tgId → { member, t }

function isPrivileged(tgId) {
  if (admins.roleOf(tgId)) return true;
  return (settings.get('allow_tg_ids') || []).map(Number).includes(Number(tgId));
}

// Natija: 'yes' | 'no' | 'unknown' (Telegram vaqtincha javob bermadi) | 'no_group'
async function membership(tgId, { fresh = false } = {}) {
  if (settings.get('open_access') || isPrivileged(tgId)) return 'yes';
  const gid = settings.get('group_id');
  if (!gid) return 'no_group';
  const c = cache.get(tgId);
  if (!fresh && c && now() - c.t < 5 * 60e3) return c.member ? 'yes' : 'no';
  try {
    const m = await tg('getChatMember', { chat_id: gid, user_id: tgId }, 8000);
    const member = ['creator', 'administrator', 'member'].includes(m.status) || (m.status === 'restricted' && m.is_member === true);
    cache.set(tgId, { member, t: now() });
    return member ? 'yes' : 'no';
  } catch (e) {
    // "user not found" — aniq a'zo emas. Boshqa xatolar (tarmoq, 429, 5xx) — noma'lum
    if (e.code === 400 && /user not found|participant_id_invalid|member not found|PARTICIPANT/i.test(e.description || '')) {
      cache.set(tgId, { member: false, t: now() });
      return 'no';
    }
    console.error('[access] getChatMember:', e.message);
    return 'unknown';
  }
}

const clearCache = () => cache.clear();

module.exports = { membership, isPrivileged, clearCache, RECHECK_MS };
