// Reyting: umumiy, sinf bo'yicha va haftalik. Faqat ommaviy maydonlar (ism, avatar, sinf, XP, ball) ko'rsatiladi;
// boshqa o'quvchilarning test tarixi hech qachon ochilmaydi.
'use strict';
const { all, get } = require('../database/db');
const { weekStartKey, now } = require('../utils/time');
const G = require('./gamification');

// Bolalar maxfiyligi: familiyaning faqat bosh harfi
function publicName(u) {
  if (u.display_name) return u.display_name;
  const ln = String(u.last_name || '').trim();
  return [String(u.first_name || '').trim() || 'O\'quvchi', ln ? ln[0] + '.' : ''].filter(Boolean).join(' ');
}

const cache = new Map();
const TTL = 5000;

function compute(type, grade) {
  const base = 'u.blocked=0 AND u.grade IS NOT NULL';
  let rows;
  if (type === 'week') {
    rows = all(`SELECT u.id, u.first_name, u.last_name, u.display_name, u.photo_url, u.grade, u.xp total_xp, u.score,
        SUM(x.amount) xp FROM xp_log x JOIN users u ON u.id=x.user_id
      WHERE ${base} AND x.day >= ? ${grade ? 'AND u.grade=?' : ''}
      GROUP BY u.id HAVING SUM(x.amount) > 0 ORDER BY xp DESC, u.score DESC, u.id LIMIT 500`, weekStartKey(), ...(grade ? [grade] : []));
  } else {
    rows = all(`SELECT u.id, u.first_name, u.last_name, u.display_name, u.photo_url, u.grade, u.xp, u.xp total_xp, u.score FROM users u
      WHERE ${base} AND u.xp > 0 ${grade ? 'AND u.grade=?' : ''} ORDER BY u.xp DESC, u.score DESC, u.id LIMIT 500`, ...(grade ? [grade] : []));
  }
  return rows.map((r, i) => ({
    rank: i + 1, id: r.id, name: publicName(r), photo_url: r.photo_url, grade: r.grade, xp: r.xp, score: r.score,
    level: G.levelOf(r.total_xp).title,
  }));
}

function board(type, grade = null, limit = 50) {
  const k = `${type}:${grade || 0}`;
  const c = cache.get(k);
  if (c && now() - c.t < TTL) return c.rows.slice(0, limit);
  const rows = compute(type, grade);
  cache.set(k, { t: now(), rows });
  return rows.slice(0, limit);
}

function forUser(user, type) {
  const grade = type === 'grade' ? user.grade : null;
  const full = board(type, grade, 500);
  const me = full.find((r) => r.id === user.id) || null;
  return { type, grade, week_start: type === 'week' ? weekStartKey() : null, top: full.slice(0, 50).map(strip(user)), me: me ? strip(user)(me) : null };
}

// Ichki ID frontendga faqat "bu men" belgisi sifatida beriladi
const strip = (user) => (r) => ({ rank: r.rank, name: r.name, photo_url: r.photo_url, grade: r.grade, xp: r.xp, score: r.score, level: r.level, me: r.id === user.id });

function overallRank(userId) {
  const u = get('SELECT xp, score, id, blocked FROM users WHERE id=?', userId);
  if (!u || !u.xp) return null;
  return get(`SELECT COUNT(*) + 1 r FROM users WHERE blocked=0 AND grade IS NOT NULL AND (xp > ? OR (xp = ? AND (score > ? OR (score = ? AND id < ?))))`,
    u.xp, u.xp, u.score, u.score, u.id).r;
}

const invalidate = () => cache.clear();

module.exports = { board, forUser, overallRank, publicName, invalidate };
