// Ilova sozlamalari (bazadagi settings jadvali). Qiymatlar JSON ko'rinishida saqlanadi.
'use strict';
const { get, run } = require('../database/db');

const DEFAULTS = {
  open_access: false,          // true — Telegram akkaunti bo'lgan har kim kiradi
  group_id: null,              // yopiq guruh (open_access o'chiq bo'lganda)
  allow_tg_ids: [],            // guruhsiz ham kira oladigan ustozlar
  required_chats: [],          // majburiy obuna: [{ chat_id, title, type, url }] — hammasiga a'zo bo'lgan o'quvchi kiradi
  instagram_url: '',           // majburiy obuna ro'yxatida ko'rsatiladigan Instagram (tekshirib bo'lmaydi)
  instagram_label: '',         // Instagram tugmasidagi yozuv (bo'sh bo'lsa — «Instagram sahifamiz»)
  practice_count: 10,          // mavzu bo'yicha mashq: savollar soni
  practice_sec_per_q: 90,      // mavzu bo'yicha mashq: har savolga vaqt
  daily_xp: 15,                // kun savoliga to'g'ri javob uchun XP
  maintenance: false,          // texnik ishlar: o'quvchilar kira olmaydi (adminlar kiradi)
  welcome_note: '',            // dashboard tepasidagi e'lon (bo'sh bo'lsa ko'rinmaydi)
};

let cache = null;
function load() {
  if (cache) return cache;
  const r = get("SELECT value FROM settings WHERE key='app'");
  let v = {};
  try { v = r ? JSON.parse(r.value) : {}; } catch { v = {}; }
  cache = { ...DEFAULTS, ...v };
  return cache;
}

function all() { return { ...load() }; }
function getSetting(key) { return load()[key]; }

function update(patch) {
  const next = { ...load() };
  for (const [k, v] of Object.entries(patch)) if (k in DEFAULTS) next[k] = v;
  run("INSERT INTO settings(key,value) VALUES('app',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", JSON.stringify(next));
  cache = next;
  return { ...next };
}

// Ichki holat (bot username, oxirgi xato va h.k.) — sozlamalardan alohida kalitlar
function getKey(key, def = null) {
  const r = get('SELECT value FROM settings WHERE key=?', key);
  try { return r ? JSON.parse(r.value) : def; } catch { return def; }
}
function setKey(key, val) {
  run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(val));
}

const resetCache = () => { cache = null; };

module.exports = { DEFAULTS, all, get: getSetting, update, getKey, setKey, resetCache };
