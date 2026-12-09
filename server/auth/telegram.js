// Telegram Mini App initData tekshiruvi (rasmiy algoritm):
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
//   secret_key = HMAC_SHA256(key = "WebAppData", data = BOT_TOKEN)
//   hash       = hex(HMAC_SHA256(key = secret_key, data = data_check_string))
// data_check_string — hash dan boshqa barcha maydonlar, alifbo tartibida, "key=value", "\n" bilan.
'use strict';
const crypto = require('node:crypto');

const MAX_AUTH_AGE_SEC = 24 * 3600;

function safeEqualHex(a, b) {
  const x = Buffer.from(String(a), 'utf8'), y = Buffer.from(String(b), 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function dataCheckString(params) {
  return [...params.entries()]
    .filter(([k]) => k !== 'hash')
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
}

function signInitData(params, botToken) {
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  return crypto.createHmac('sha256', secret).update(dataCheckString(params)).digest('hex');
}

// Natija: { ok: true, user } yoki { ok: false, reason }
function verifyInitData(initData, botToken, nowSec = Date.now() / 1000) {
  if (!botToken) return { ok: false, reason: 'no_token' };
  if (typeof initData !== 'string' || !initData || initData.length > 8192) return { ok: false, reason: 'empty' };
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return { ok: false, reason: 'no_hash' };
  if (!safeEqualHex(signInitData(params, botToken), hash)) return { ok: false, reason: 'bad_hash' };
  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate) || nowSec - authDate > MAX_AUTH_AGE_SEC) return { ok: false, reason: 'expired' };
  if (authDate - nowSec > 300) return { ok: false, reason: 'future' };
  let user;
  try { user = JSON.parse(params.get('user') || 'null'); } catch { return { ok: false, reason: 'bad_user' }; }
  if (!user || !Number.isSafeInteger(user.id) || user.id <= 0) return { ok: false, reason: 'bad_user' };
  return {
    ok: true,
    user: {
      tg_id: user.id,
      first_name: String(user.first_name || '').slice(0, 64),
      last_name: String(user.last_name || '').slice(0, 64),
      username: user.username ? String(user.username).slice(0, 64) : null,
      photo_url: /^https:\/\/[^\s"'<>]+$/.test(String(user.photo_url || '')) ? String(user.photo_url).slice(0, 500) : null,
    },
  };
}

module.exports = { verifyInitData, signInitData, dataCheckString, MAX_AUTH_AGE_SEC };
