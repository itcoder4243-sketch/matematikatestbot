// So'rovlarni cheklash (token-bucket) va noto'g'ri kirish urinishlarini IP bo'yicha hisoblash.
// Bir sinf bitta Wi-Fi (bitta IP) orqali kirishi mumkin — IP limiti keng, foydalanuvchi limiti alohida.
'use strict';
const { HttpError } = require('../utils/http');

const LIMITS = {
  ip: [1200, 60e3],       // bitta IP dan daqiqasiga
  static: [600, 60e3],
  user: [240, 60e3],      // bitta o'quvchi
  admin: [900, 60e3],
  login: [30, 60e3],      // kirish so'rovlari, IP bo'yicha
};

const buckets = new Map();
function limited(key, [cap, per]) {
  const t = Date.now();
  let b = buckets.get(key);
  if (!b) { b = { tokens: cap, t }; buckets.set(key, b); }
  b.tokens = Math.min(cap, b.tokens + ((t - b.t) / per) * cap);
  b.t = t;
  if (b.tokens < 1) return true;
  b.tokens -= 1;
  return false;
}

// Noto'g'ri login (soxta/eskirgan initData) — 15 daqiqada 20 tadan ko'p bo'lsa IP vaqtincha bloklanadi
const FAIL_WINDOW = 15 * 60e3, FAIL_MAX = 20;
const fails = new Map();
function failCount(ip) { const f = fails.get(ip); return f && Date.now() - f.t < FAIL_WINDOW ? f.n : 0; }
function recordFail(ip) { const n = failCount(ip); fails.set(ip, { n: n + 1, t: n ? fails.get(ip).t : Date.now() }); }
function assertNotBlocked(ip) {
  if (failCount(ip) >= FAIL_MAX) throw new HttpError(429, "Juda ko'p noto'g'ri urinish. 15 daqiqadan so'ng qayta urinib ko'ring.");
}
const clearFails = (ip) => fails.delete(ip);

setInterval(() => {
  const t = Date.now();
  for (const [k, b] of buckets) if (t - b.t > 10 * 60e3) buckets.delete(k);
  for (const [k, f] of fails) if (t - f.t > FAIL_WINDOW) fails.delete(k);
}, 5 * 60e3).unref();

module.exports = { LIMITS, limited, recordFail, assertNotBlocked, clearFails, failCount };
