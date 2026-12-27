// Majburiy obuna (kino botlardagi kabi): admin belgilagan Telegram kanal va guruhlarga a'zo bo'lmagan o'quvchi
// testlarni ishlay olmaydi — botda va Mini App'da kanallar ro'yxati va «✅ Tekshirish» tugmasi chiqadi.
// A'zolik bot orqali (getChatMember) tekshiriladi, shuning uchun bot har bir kanal/guruhda admin bo'lishi kerak.
// Instagram obunasini tekshirishning imkoni yo'q (Instagram buning uchun API bermaydi) — havola faqat ko'rsatiladi.
'use strict';
const settings = require('./settings');
const access = require('./access');
const { tg } = require('../bot/telegram-api');
const { HttpError } = require('../utils/http');
const { now } = require('../utils/time');

const CACHE_MS = 5 * 60e3;
const cache = new Map(); // tgId → { missing: [chat_id], t }

const required = () => settings.get('required_chats') || [];
const instagram = () => settings.get('instagram_url') || '';
// Tugmadagi yozuv: admin bergan nom, bo'lmasa kanalning Telegram'dagi nomi
const name = (c) => c.label || c.title;
const igLabel = () => settings.get('instagram_label') || 'Instagram sahifamiz';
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
const payload = (missing) => ({ chats: missing.map((c) => ({ chat_id: c.chat_id, title: name(c), url: c.url, type: c.type })),
  instagram: instagram() || null, instagram_label: igLabel() });

const clearCache = (tgId) => (tgId ? cache.delete(tgId) : cache.clear());

// Kirishda va har bir test/mashq boshlanishida: ro'yxatdagi hammasiga a'zo bo'lmasa — 403 va qolgan kanallar.
// Har safar Telegram'dan yangidan so'raladi: o'quvchi kanaldan chiqib ketsa ham, admin yangi kanal qo'shsa ham darhol ushlanadi.
async function requireFor(user) {
  if (!required().length || access.isPrivileged(user.tg_id)) return;
  const s = await check(user.tg_id, { fresh: true });
  if (s.ok) return;
  throw Object.assign(new HttpError(403, "Testlarni ishlash uchun quyidagi kanal va guruhlarga obuna bo'ling, so'ng «✅ Tekshirish» tugmasini bosing."),
    { reason: 'not_subscribed', data: payload(s.missing) });
}

// Admin ro'yxatni o'zgartirgan vaqt: kirib turgan sessiyalar 30 daqiqani kutmay, keyingi so'rovdayoq qayta tekshiriladi
let changed = null;
const changedAt = () => (changed ??= settings.getKey('sub_changed_at', 0));
function markChanged() { changed = now(); settings.setKey('sub_changed_at', changed); clearCache(); }

module.exports = { check, requireFor, payload, required, instagram, igLabel, name, clearCache, changedAt, markChanged };
