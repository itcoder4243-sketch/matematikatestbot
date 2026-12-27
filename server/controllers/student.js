// O'quvchi API: profil, sinf tanlash, testlar, mavzular, kun savoli, reyting, natijalar, yutuqlar, bildirishnomalar.
// O'quvchi faqat o'zining shaxsiy natijalarini ko'radi.
'use strict';
const { route } = require('../api/router');
const { get, all, run } = require('../database/db');
const { forbidden } = require('../utils/http');
const { weekStartKey, dayKey } = require('../utils/time');
const V = require('../validators');
const G = require('../services/gamification');
const A = require('../services/attempts');
const daily = require('../services/daily');
const leaderboard = require('../services/leaderboard');
const notifications = require('../services/notifications');
const settings = require('../services/settings');
const subscription = require('../services/subscription');

function me(user, role) {
  const u = get('SELECT * FROM users WHERE id=?', user.id);
  const cls = u.grade ? get('SELECT * FROM classes WHERE id=?', u.grade) : null;
  return {
    name: leaderboard.publicName(u), first_name: u.first_name, last_name: u.last_name, username: u.username, photo_url: u.photo_url,
    grade: u.grade, class: cls ? { id: cls.id, name: cls.name, title: cls.title, color: cls.color } : null,
    xp: u.xp, stars: u.stars, score: u.score, streak: u.streak, best_streak: u.best_streak,
    active_today: u.last_active_day === dayKey(),
    level: G.levelOf(u.xp), rank: leaderboard.overallRank(u.id), role: role || null,
    unread: notifications.unreadCount(u), joined_at: u.created_at,
  };
}

route('GET', '/api/me', ({ user, role }) => me(user, role), { auth: 'session' });
route('GET', '/api/classes', () => all('SELECT id, name, title, color FROM classes ORDER BY sort'), { auth: 'none' });

// Sinfni o'quvchi faqat birinchi kirishda tanlaydi; keyin uni faqat admin o'zgartiradi
route('POST', '/api/me/grade', ({ user, body, role }) => {
  const g = V.grade(body.grade);
  if (user.grade && !role) forbidden("Sinfni o'zgartirish uchun ustozingizga murojaat qiling");
  run('UPDATE users SET grade=? WHERE id=?', g, user.id);
  return me({ ...user, grade: g }, role);
}, { auth: 'session' });

route('GET', '/api/dashboard', ({ user, role }) => {
  const d = daily.today(user);
  const weekXp = get('SELECT COALESCE(SUM(amount),0) s FROM xp_log WHERE user_id=? AND day >= ?', user.id, weekStartKey()).s;
  return {
    me: me(user, role),
    daily: { available: d.available, answered: !!d.answered, is_correct: d.is_correct ?? null },
    tests: A.testsFor(user).slice(0, 3),
    recent: A.history(user.id, 3),
    week_xp: weekXp,
    mistakes: A.mistakeQuestions(user.id, 50).length,
    note: settings.get('welcome_note') || '',
  };
});

route('GET', '/api/tests', ({ user }) => A.testsFor(user));
// Test yoki mashq boshlanishidan oldin majburiy obuna har safar yangidan tekshiriladi
const subscribed = (fn) => async (ctx) => { await subscription.requireFor(ctx.user); return fn(ctx); };
route('POST', '/api/tests/:id/start', subscribed(({ user, params }) => ({ attempt_id: A.startTest(user, V.id(params.id)) })), { body: 100 });
route('GET', '/api/topics', ({ user }) => A.topicsFor(user));
route('POST', '/api/topics/:id/start', subscribed(({ user, params }) => ({ attempt_id: A.startTopic(user, V.id(params.id)) })), { body: 100 });
route('POST', '/api/practice/quick', subscribed(({ user }) => ({ attempt_id: A.startQuick(user) })), { body: 100 });
route('POST', '/api/practice/mistakes', subscribed(({ user }) => ({ attempt_id: A.startMistakes(user) })), { body: 100 });

route('GET', '/api/attempts/:id', ({ user, params }) => A.state(user, V.id(params.id)));
route('PUT', '/api/attempts/:id/answers/:pos', ({ user, params, body }) => A.save(user, V.id(params.id), V.int(params.pos, { min: 0, max: 200 }), body.answer));
route('POST', '/api/attempts/:id/finish', ({ user, params }) => A.finish(user, V.id(params.id)), { body: 100 });
route('GET', '/api/attempts/:id/result', ({ user, params }) => A.result(V.id(params.id), { userId: user.id }));
route('GET', '/api/history', ({ user }) => A.history(user.id, 100));

route('GET', '/api/stats/me', ({ user }) => {
  const totals = get(`SELECT COUNT(*) tests, COALESCE(SUM(correct),0) correct, COALESCE(SUM(total),0) total, AVG(percent) avg, MAX(percent) best,
    COALESCE(SUM(duration_sec),0) secs FROM test_attempts WHERE user_id=? AND finished_at IS NOT NULL`, user.id);
  const daily_ = get('SELECT COUNT(*) n, COALESCE(SUM(is_correct),0) c FROM daily_answers WHERE user_id=?', user.id);
  return { totals: { ...totals, avg: totals.avg == null ? null : Math.round(totals.avg * 10) / 10 }, daily: daily_, topics: A.topicsFor(user), history: A.history(user.id, 30) };
});

route('GET', '/api/achievements', ({ user }) => {
  const u = get('SELECT xp FROM users WHERE id=?', user.id);
  return { achievements: G.achievementsFor(user.id), levels: G.LEVELS, level: G.levelOf(u.xp), xp: u.xp };
});

route('GET', '/api/leaderboard', ({ user, query }) => {
  const type = ['all', 'grade', 'week'].includes(query.get('type')) ? query.get('type') : 'grade';
  return leaderboard.forUser(user, type);
});

route('GET', '/api/daily', ({ user }) => daily.today(user));
route('POST', '/api/daily/answer', subscribed(({ user, body }) => daily.answer(user, body.answer)));

route('GET', '/api/notifications', ({ user }) => notifications.listFor(user));
route('POST', '/api/notifications/read', ({ user }) => { notifications.markRead(user); return { ok: true }; }, { auth: 'session', body: 100 });
