// Majburiy obuna (kino botlardagi kabi): admin belgilagan Telegram kanal va guruhlarga a'zo bo'lmagan o'quvchi
// testlarni ishlay olmaydi — botda va Mini App'da kanallar ro'yxati va «✅ Tekshirish» tugmasi chiqadi.
// A'zolik bot orqali (getChatMember) tekshiriladi, shuning uchun bot har bir kanal/guruhda admin bo'lishi kerak.
// Instagram obunasini tekshirishning imkoni yo'q (Instagram buning uchun API bermaydi) — havola faqat ko'rsatiladi.
'use strict';
const settings = require('./settings');
const { tg } = require('../bot/telegram-api');
const { now } = require('../utils/time');

const CACHE_MS = 5 * 60e3;
const cache = new Map(); // tgId → { missing: [chat_id], t }

const required = () => settings.get('required_chats') || [];
const instagram = () => settings.get('instagram_url') || '';
const MEMBER = (m) => ['creator', 'administrator', 'member'].includes(m.status) || (m.status === 'restricted' && m.is_member === true);
const NOT_MEMBER = /user not found|participant_id_invalid|member not found|PARTICIPANT/i;

// Natija: { ok, missing: [{ chat_id, title, url, type }] }.
// Bot kanalga kira olmasa yoki Telegram javob bermasa, o'sha kanal uchun o'quvchi bloklanmaydi (xato logga yoziladi).
async function check(tgId, { fresh = false } = {}) {
  const list = required();
  if (!list.length) return { ok: true, missing: [] };
  const c = cache.get(tgId);
  let ids;
  if (!fresh && c && now() - c.t < CACHE_MS) ids = c.missing;
  else {
    ids = [];
    for (const ch of list) {
      try {
        if (!MEMBER(await tg('getChatMember', { chat_id: ch.chat_id, user_id: tgId }, 8000))) ids.push(ch.chat_id);
      } catch (e) {
        if (e.code === 400 && NOT_MEMBER.test(e.description || '')) ids.push(ch.chat_id);
        else console.error('[obuna] getChatMember', ch.chat_id, e.message);
      }
    }
    cache.set(tgId, { missing: ids, t: now() });
  }
  const missing = list.filter((ch) => ids.includes(ch.chat_id));
  return { ok: !missing.length, missing };
}

// O'quvchiga ko'rsatiladigan ro'yxat: obuna bo'lishi kerak bo'lgan kanallar va (bo'lsa) Instagram
const payload = (missing) => ({ chats: missing.map(({ chat_id, title, url, type }) => ({ chat_id, title, url, type })), instagram: instagram() || null });

const clearCache = (tgId) => (tgId ? cache.delete(tgId) : cache.clear());

module.exports = { check, payload, required, instagram, clearCache };
