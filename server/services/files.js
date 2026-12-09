// Vaqtinchalik yuklab olish havolalari. Telegram Mini App'da fayl yuklash uchun (Telegram.WebApp.downloadFile)
// oddiy URL kerak — Authorization sarlavhasini berib bo'lmaydi. Shuning uchun admin so'ragan fayl xotirada
// 10 daqiqa saqlanadi va taxmin qilib bo'lmaydigan bir martalik havola beriladi.
'use strict';
const crypto = require('node:crypto');
const { now } = require('../utils/time');

const TTL = 10 * 60e3;
const store = new Map();

function put(buf, filename, type) {
  for (const [k, v] of store) if (now() - v.t > TTL) store.delete(k);
  const token = crypto.randomBytes(24).toString('base64url');
  store.set(token, { buf, filename: filename.replace(/[^\w.\-]/g, '_'), type, t: now() });
  return `/api/dl/${token}/${encodeURIComponent(filename.replace(/[^\w.\-]/g, '_'))}`;
}

function take(token) {
  const f = store.get(token);
  if (!f || now() - f.t > TTL) { store.delete(token); return null; }
  return f;
}

module.exports = { put, take };
