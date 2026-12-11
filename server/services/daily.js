// Kun savoli: har kuni har bir sinf uchun bitta savol. Admin oldindan belgilashi mumkin,
// aks holda server o'zi so'nggi 30 kunda takrorlanmagan savolni tanlaydi: avval shu sinfning savollaridan,
// bo'lmasa shu sinfga ochilgan faol testlardagi savollardan, u ham bo'lmasa istalgan tasdiqlangan savoldan.
'use strict';
const { get, all, run, tx } = require('../database/db');
const { now, dayKey, addDays } = require('../utils/time');
const { bad, HttpError } = require('../utils/http');
const Q = require('./questions');
const G = require('./gamification');
const settings = require('./settings');
const attempts = require('./attempts');

function ensure(grade, day = dayKey()) {
  let c = get('SELECT * FROM daily_challenges WHERE day=? AND grade=?', day, grade);
  if (c) return c;
  const since = addDays(day, -30);
  const fresh = `active=1 AND kind IN ('mcq','number','expression','compare','sequence')
    AND id NOT IN (SELECT question_id FROM daily_challenges WHERE grade=? AND day >= ?)`;
  const q = get(`SELECT id FROM questions WHERE ${fresh} AND grade=? ORDER BY difficulty>1 DESC, random() LIMIT 1`, grade, since, grade)
    || get(`SELECT id FROM questions WHERE ${fresh} AND id IN (SELECT tq.question_id FROM test_questions tq JOIN tests t ON t.id=tq.test_id
        WHERE t.status='active' AND ${attempts.OPEN_SQL}) ORDER BY difficulty>1 DESC, random() LIMIT 1`, grade, since, grade)
    || get(`SELECT id FROM questions WHERE ${fresh} ORDER BY random() LIMIT 1`, grade, since)
    || get("SELECT id FROM questions WHERE active=1 AND kind IN ('mcq','number','expression','compare','sequence') ORDER BY random() LIMIT 1");
  if (!q) return null;
  run('INSERT OR IGNORE INTO daily_challenges(day, grade, question_id) VALUES(?,?,?)', day, grade, q.id);
  return get('SELECT * FROM daily_challenges WHERE day=? AND grade=?', day, grade);
}

// Kun savolida variantlar aralashtirilmaydi — hamma bir xil ko'radi
const identityKey = (row) => (row.kind === 'mcq' ? { order: JSON.parse(row.data).options.map((_, i) => i) }
  : row.kind === 'match' ? { right: JSON.parse(row.data).right.map((_, i) => i) } : {});

function reveal(q, key, stored) {
  const p = Q.parse(q);
  const d = Q.describe(q, key, stored);
  return { correct_text: d.correct, user_text: d.user, explanation: p.explanation || '', steps: p.steps,
    solution: p.kind === 'mcq' ? { index: p.answer.index } : p.kind === 'compare' ? { sign: p.answer.sign } : { values: p.answer.values } };
}

function today(user) {
  const c = ensure(user.grade);
  if (!c) return { available: false };
  const q = get('SELECT * FROM questions WHERE id=?', c.question_id);
  const key = identityKey(q);
  const view = attempts.clientView(q, key);
  const ans = get('SELECT * FROM daily_answers WHERE challenge_id=? AND user_id=?', c.id, user.id);
  const solvedBy = get('SELECT COUNT(*) n, COALESCE(SUM(is_correct),0) c FROM daily_answers WHERE challenge_id=?', c.id);
  const out = { available: true, day: c.day, question: view, answered: !!ans, xp: settings.get('daily_xp'), stats: { answered: solvedBy.n, correct: solvedBy.c } };
  if (ans) Object.assign(out, { is_correct: !!ans.is_correct, answer: JSON.parse(ans.answer), ...reveal(q, key, JSON.parse(ans.answer)) });
  return out;
}

function answer(user, given) {
  const c = ensure(user.grade);
  if (!c) bad("Bugun kun savoli yo'q");
  const q = get('SELECT * FROM questions WHERE id=?', c.question_id);
  const key = identityKey(q);
  const stored = Q.normalizeGiven(q, key, given);
  if (stored === null) bad('Javobni kiriting');
  const ok = Q.isCorrect(q, key, stored);
  const res = tx(() => {
    if (get('SELECT 1 FROM daily_answers WHERE challenge_id=? AND user_id=?', c.id, user.id)) throw new HttpError(409, 'Bugungi savolga allaqachon javob bergansiz');
    run('INSERT INTO daily_answers(challenge_id, user_id, answer, is_correct, answered_at) VALUES(?,?,?,?,?)', c.id, user.id, JSON.stringify(stored), ok ? 1 : 0, now());
    const xp = ok ? settings.get('daily_xp') : 3; // urinish uchun ham ozgina rag'bat
    G.addXp(user.id, xp, 'daily', c.id);
    G.touchActivity(user.id);
    return { xp, achievements: G.checkAchievements(user.id) };
  });
  return { is_correct: ok, ...res, ...reveal(q, key, stored) };
}

// Admin: kelgusi kunlar rejasi
function plan(days = 7) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const day = addDays(dayKey(), i);
    for (const grade of [1, 2, 3, 4]) {
      const c = get(`SELECT dc.*, q.text, q.kind, (SELECT COUNT(*) FROM daily_answers d WHERE d.challenge_id=dc.id) answered,
        (SELECT COALESCE(SUM(is_correct),0) FROM daily_answers d WHERE d.challenge_id=dc.id) correct
        FROM daily_challenges dc JOIN questions q ON q.id=dc.question_id WHERE dc.day=? AND dc.grade=?`, day, grade);
      out.push({ day, grade, challenge: c || null });
    }
  }
  return out;
}

// Admin istalgan tasdiqlangan savolni bir sinfga yoki barcha sinflarga (grade: 'all') belgilaydi.
// Javob berilgan sinflar o'tkazib yuboriladi (o'quvchi javobi boshqa savolga yopishib qolmasin).
function setFor(actor, { day, grade, question_id }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day))) bad("Sana noto'g'ri");
  if (day < dayKey()) bad("O'tgan kun uchun belgilab bo'lmaydi");
  const q = get(`SELECT * FROM questions WHERE id=? AND active=1 AND kind IN ('mcq','number','expression','compare','sequence')`, Number(question_id));
  if (!q) bad('Savol topilmadi yoki kun savoliga mos emas');
  const grades = grade === 'all' ? [1, 2, 3, 4] : [Number(grade)];
  if (grades.some((g) => ![1, 2, 3, 4].includes(g))) bad("Sinf noto'g'ri");
  const skipped = [];
  for (const g of grades) {
    const c = get('SELECT * FROM daily_challenges WHERE day=? AND grade=?', day, g);
    if (c && c.question_id !== q.id && get('SELECT 1 FROM daily_answers WHERE challenge_id=?', c.id)) { skipped.push(g); continue; }
    run(`INSERT INTO daily_challenges(day, grade, question_id, set_by) VALUES(?,?,?,?)
      ON CONFLICT(day, grade) DO UPDATE SET question_id=excluded.question_id, set_by=excluded.set_by`, day, g, q.id, actor.tg_id);
  }
  if (skipped.length === grades.length) bad("Bu kun savoliga o'quvchilar javob berib bo'lgan — almashtirib bo'lmaydi. Ertangi kunga belgilang.");
  return { skipped };
}

module.exports = { ensure, today, answer, plan, setFor };
