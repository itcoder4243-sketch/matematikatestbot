// Sessiyalar: tasodifiy token mijozga beriladi, bazada esa faqat uning SHA-256 xeshi saqlanadi.
// Baza nusxasi qo'lga tushsa ham, undagi ma'lumot bilan tizimga kirib bo'lmaydi.
'use strict';
const crypto = require('node:crypto');
const { get, run } = require('../database/db');
const config = require('../config');
const { now } = require('../utils/time');

const hashToken = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

function create(userId, ip) {
  const token = crypto.randomBytes(32).toString('base64url');
  const t = now();
  run('INSERT INTO sessions(token_hash, user_id, created_at, expires_at, last_used_at, ip) VALUES(?,?,?,?,?,?)',
    hashToken(token), userId, t, t + config.sessionTtlMs, t, ip || null);
  return { token, expires_at: t + config.sessionTtlMs };
}

// Token haqiqiy va muddati o'tmagan bo'lsa — sessiya qatorini qaytaradi
function lookup(token) {
  if (!token || typeof token !== 'string' || token.length > 100) return null;
  const h = hashToken(token);
  const s = get('SELECT * FROM sessions WHERE token_hash=?', h);
  if (!s) return null;
  if (s.expires_at < now()) { run('DELETE FROM sessions WHERE token_hash=?', h); return null; }
  if (now() - (s.last_used_at || 0) > 5 * 60e3) run('UPDATE sessions SET last_used_at=? WHERE token_hash=?', now(), h);
  return s;
}

const revoke = (token) => run('DELETE FROM sessions WHERE token_hash=?', hashToken(token));
const revokeUser = (userId) => run('DELETE FROM sessions WHERE user_id=?', userId);
const purgeExpired = () => run('DELETE FROM sessions WHERE expires_at < ?', now());

function tokenFrom(req) {
  const h = String(req.headers.authorization || '');
  return /^Bearer\s+/i.test(h) ? h.replace(/^Bearer\s+/i, '').trim() : null;
}

module.exports = { create, lookup, revoke, revokeUser, purgeExpired, tokenFrom, hashToken };
