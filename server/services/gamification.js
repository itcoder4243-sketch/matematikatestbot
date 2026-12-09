// O'yinlashtirish: XP, yulduzlar, darajalar, yutuqlar va ketma-ket faol kunlar (streak).
// Rag'bat ijobiy: ball faqat qo'shiladi, hech qachon ayirilmaydi; bir testni qayta ishlab "ball yig'ish" cheklangan.
'use strict';
const { get, all, run } = require('../database/db');
const { now, dayKey, addDays } = require('../utils/time');
const notifications = require('./notifications');

const LEVELS = [
  { min: 0, title: 'Boshlovchi matematik', icon: '🌱' },
  { min: 200, title: 'Yosh matematik', icon: '✏️' },
  { min: 600, title: 'Zukko matematik', icon: '💡' },
  { min: 1500, title: 'Matematik bilimdon', icon: '📐' },
  { min: 3000, title: 'Matematik chempion', icon: '🏆' },
  { min: 6000, title: 'Prezident maktabi nomzodi', icon: '🎓' },
];

function levelOf(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i++;
  const cur = LEVELS[i], next = LEVELS[i + 1] || null;
  return {
    index: i + 1, title: cur.title, icon: cur.icon, min: cur.min,
    next: next ? { title: next.title, min: next.min } : null,
    progress: next ? Math.round(((xp - cur.min) / (next.min - cur.min)) * 100) : 100,
  };
}

// O'zbekiston maktablaridagi 5 ballik baho
const markOf = (p) => (p >= 86 ? 5 : p >= 71 ? 4 : p >= 56 ? 3 : 2);
const starsOf = (p) => (p >= 90 ? 3 : p >= 70 ? 2 : p >= 50 ? 1 : 0);

function motivation(percent) {
  if (percent >= 100) return { emoji: '🏆', title: 'Mukammal!', text: 'Barcha savollarga to\'g\'ri javob berdingiz. Siz haqiqiy matematik chempionsiz!' };
  if (percent >= 86) return { emoji: '🌟', title: 'Ajoyib natija!', text: 'Juda zo\'r ishladingiz. Prezident maktabi sari ishonchli qadam!' };
  if (percent >= 71) return { emoji: '🎉', title: 'Yaxshi natija!', text: 'Bilimingiz mustahkam. Xatolarni ko\'rib chiqsangiz, keyingi safar yanada yuqori bo\'ladi.' };
  if (percent >= 56) return { emoji: '💪', title: 'Yaxshi harakat!', text: 'Siz to\'g\'ri yo\'ldasiz. Xatolar ustida ishlang — har bir xato yangi bilim.' };
  return { emoji: '🌱', title: 'Boshlanishi yaxshi!', text: 'Har bir chempion shunday boshlagan. Yechimlarni o\'qib chiqing va yana urinib ko\'ring!' };
}

const ACHIEVEMENTS = [
  { code: 'first_test', title: 'Birinchi qadam', description: 'Birinchi testni yakunladingiz', icon: '🎉', xp: 20 },
  { code: 'tests_10', title: 'Tirishqoq', description: '10 ta test yakunlandi', icon: '📚', xp: 50 },
  { code: 'tests_50', title: 'Matematika ishqibozi', description: '50 ta test yakunlandi', icon: '🏅', xp: 150 },
  { code: 'correct_100', title: 'Yuzta to\'g\'ri', description: '100 ta to\'g\'ri javob', icon: '💯', xp: 80 },
  { code: 'correct_500', title: 'Bilimlar xazinasi', description: '500 ta to\'g\'ri javob', icon: '💎', xp: 200 },
  { code: 'high_5', title: 'Barqaror a\'lochi', description: 'Ketma-ket 5 ta testda 80% dan yuqori natija', icon: '🔥', xp: 100 },
  { code: 'perfect', title: 'Mukammallik', description: 'Testda 100% natija', icon: '🌟', xp: 50 },
  { code: 'logic_master', title: 'Mantiq ustasi', description: 'Mantiqiy masalalarga 25 ta to\'g\'ri javob', icon: '🧠', xp: 100 },
  { code: 'fast', title: 'Tezkor matematik', description: 'Vaqtning yarmidan kamida 80% natija (kamida 5 savol)', icon: '🚀', xp: 60 },
  { code: 'streak_7', title: 'Bir haftalik odat', description: '7 kun ketma-ket faol bo\'ldingiz', icon: '📅', xp: 100 },
  { code: 'daily_10', title: 'Kun savoli ustasi', description: '10 ta kun savoliga to\'g\'ri javob', icon: '🎯', xp: 80 },
  { code: 'mistakes_fixed', title: 'Xatodan saboq', description: '"Xatolar ustida ishlash"da 80% dan yuqori natija', icon: '🔁', xp: 50 },
];

function seedAchievements() {
  ACHIEVEMENTS.forEach((a, i) => run(`INSERT INTO achievements(code,title,description,icon,xp,sort) VALUES(?,?,?,?,?,?)
    ON CONFLICT(code) DO UPDATE SET title=excluded.title, description=excluded.description, icon=excluded.icon, xp=excluded.xp, sort=excluded.sort`,
  a.code, a.title, a.description, a.icon, a.xp, i));
}

function addXp(userId, amount, reason, refId = null) {
  if (!amount) return;
  run('INSERT INTO xp_log(user_id, amount, reason, ref_id, day, created_at) VALUES(?,?,?,?,?,?)', userId, amount, reason, refId, dayKey(), now());
  run('UPDATE users SET xp = xp + ? WHERE id=?', amount, userId);
}

// Faol kun: bugun birinchi marta faol bo'lsa streak yangilanadi
function touchActivity(userId) {
  const today = dayKey();
  const u = get('SELECT last_active_day, streak, best_streak FROM users WHERE id=?', userId);
  if (u.last_active_day === today) return u.streak;
  const streak = u.last_active_day === addDays(today, -1) ? u.streak + 1 : 1;
  run('UPDATE users SET streak=?, best_streak=MAX(best_streak, ?), last_active_day=? WHERE id=?', streak, streak, today, userId);
  return streak;
}

// Yangi yutuqlarni tekshiradi va beradi. ctx: oxirgi yakunlangan urinish (bo'lsa)
function checkAchievements(userId, ctx = {}) {
  const have = new Set(all('SELECT code FROM user_achievements WHERE user_id=?', userId).map((r) => r.code));
  const earned = [];
  const give = (code) => { if (!have.has(code)) { have.add(code); earned.push(code); } };

  const st = get(`SELECT COUNT(*) n, COALESCE(SUM(correct),0) c FROM test_attempts WHERE user_id=? AND finished_at IS NOT NULL`, userId);
  if (st.n >= 1) give('first_test');
  if (st.n >= 10) give('tests_10');
  if (st.n >= 50) give('tests_50');
  const dailyCorrect = get(`SELECT COUNT(*) n FROM daily_answers WHERE user_id=? AND is_correct=1`, userId).n;
  if (st.c + dailyCorrect >= 100) give('correct_100');
  if (st.c + dailyCorrect >= 500) give('correct_500');
  const last5 = all(`SELECT percent FROM test_attempts WHERE user_id=? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 5`, userId);
  if (last5.length === 5 && last5.every((r) => r.percent >= 80)) give('high_5');
  if (ctx.attempt) {
    const a = ctx.attempt;
    if (a.percent >= 100 && a.total >= 5) give('perfect');
    const limit = a.deadline_at - a.started_at;
    if (a.total >= 5 && a.percent >= 80 && a.duration_sec * 1000 <= limit / 2) give('fast');
    if (a.mode === 'mistakes' && a.percent >= 80 && a.total >= 3) give('mistakes_fixed');
  }
  const logic = get(`SELECT COUNT(*) n FROM attempt_answers aa JOIN test_attempts ta ON ta.id=aa.attempt_id
    JOIN topics t ON t.id=aa.topic_id WHERE ta.user_id=? AND aa.is_correct=1 AND t.category IN ('logic','olympiad')`, userId).n;
  if (logic >= 25) give('logic_master');
  const u = get('SELECT streak FROM users WHERE id=?', userId);
  if (u.streak >= 7) give('streak_7');
  if (dailyCorrect >= 10) give('daily_10');

  const out = [];
  for (const code of earned) {
    const a = get('SELECT * FROM achievements WHERE code=?', code);
    if (!a) continue;
    run('INSERT OR IGNORE INTO user_achievements(user_id, code, earned_at) VALUES(?,?,?)', userId, code, now());
    addXp(userId, a.xp, 'achievement', null);
    notifications.push(userId, 'achievement', `${a.icon} Yangi yutuq: ${a.title}`, `${a.description}. +${a.xp} XP`);
    out.push({ code: a.code, title: a.title, icon: a.icon, description: a.description, xp: a.xp });
  }
  return out;
}

function achievementsFor(userId) {
  return all(`SELECT a.code, a.title, a.description, a.icon, a.xp, ua.earned_at FROM achievements a
    LEFT JOIN user_achievements ua ON ua.code=a.code AND ua.user_id=? ORDER BY a.sort`, userId);
}

module.exports = { LEVELS, levelOf, markOf, starsOf, motivation, ACHIEVEMENTS, seedAchievements, addXp, touchActivity, checkAchievements, achievementsFor };
