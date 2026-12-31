// Test engine: testni boshlash, javoblarni saqlash, yakunlash va tahlil.
// To'g'ri javoblar test davomida hech qachon frontendga berilmaydi; tekshiruv faqat serverda.
// Vaqt serverda nazorat qilinadi: muddat tugagach javob qabul qilinmaydi va test o'zi yakunlanadi.
'use strict';
const crypto = require('node:crypto');
const { get, all, run, tx } = require('../database/db');
const { now, dayKey, dayStart } = require('../utils/time');
const { HttpError, bad, notFound, forbidden } = require('../utils/http');
const Q = require('./questions');
const G = require('./gamification');
const settings = require('./settings');
const notifications = require('./notifications');

const GRACE_MS = 5000; // tarmoq kechikishi uchun

// ---------------------------------------------------------------- savollarni tanlash
function randomRows(where, params, limit) {
  return all(`SELECT * FROM questions WHERE active=1 AND ${where} ORDER BY random() LIMIT ?`, ...params, limit);
}

// Test faqat admin biriktirgan va tasdiqlagan savollardan tuziladi.
// Biriktirilganlar question_count dan ko'p bo'lsa — ulardan tasodifiy shuncha tanlanadi.
function questionsForTest(test) {
  const rows = all(`SELECT q.* FROM test_questions tq JOIN questions q ON q.id=tq.question_id
    WHERE tq.test_id=? AND q.active=1 ORDER BY tq.pos, q.id`, test.id);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (rows.length > test.question_count) {
    const pick = new Set(shuffle([...rows]).slice(0, test.question_count).map((q) => q.id));
    const chosen = rows.filter((q) => pick.has(q.id));
    return test.shuffle ? shuffle(chosen) : chosen;
  }
  return test.shuffle ? shuffle(rows) : rows;
}

// ---------------------------------------------------------------- urinish yaratish
function create(user, { mode, testId = null, topicId = null, title, rows, timeLimitSec, shuffle = true }) {
  if (!rows.length) bad("Bu bo'limda hali savollar yo'q. Ustozingiz tez orada qo'shadi!");
  const t = now();
  return tx(() => {
    const r = run(`INSERT INTO test_attempts(user_id, test_id, topic_id, grade, mode, title, started_at, deadline_at, total, max_score)
      VALUES(?,?,?,?,?,?,?,?,?,?)`, user.id, testId, topicId, user.grade, mode, title, t, t + timeLimitSec * 1000, rows.length,
    rows.reduce((s, q) => s + q.difficulty * 10, 0));
    const id = Number(r.lastInsertRowid);
    rows.forEach((q, pos) => {
      const { key } = Q.buildView(q, { shuffle });
      run('INSERT INTO attempt_answers(attempt_id, question_id, topic_id, pos, snapshot, view) VALUES(?,?,?,?,?,?)',
        id, q.id, q.topic_id, pos, Q.snapshotOf(q), JSON.stringify(key));
    });
    return id;
  });
}

// Test o'quvchi sinfiga ochiqmi: open_grades bo'sh bo'lsa — faqat testning o'z sinfi
const OPEN_SQL = "instr(',' || COALESCE(t.open_grades, t.grade) || ',', ',' || CAST(? AS INTEGER) || ',') > 0";
const openFor = (test, grade) => String(test.open_grades || test.grade).split(',').map(Number).includes(grade);

const openAttempt = (userId, where, ...p) => get(`SELECT id FROM test_attempts WHERE user_id=? AND finished_at IS NULL AND deadline_at > ? AND ${where}`, userId, now() - GRACE_MS, ...p);

function startTest(user, testId) {
  const test = get('SELECT * FROM tests WHERE id=?', testId);
  if (!test || test.status === 'draft') notFound('Test topilmadi');
  if (test.status !== 'active') bad('Bu test hozircha yopiq');
  if (!openFor(test, user.grade)) forbidden('Bu test boshqa sinf uchun');
  const open = openAttempt(user.id, 'test_id=?', test.id);
  if (open) return open.id; // tugallanmagan urinish davom ettiriladi
  return create(user, { mode: 'test', testId: test.id, topicId: test.topic_id, title: test.title, rows: questionsForTest(test), timeLimitSec: test.time_limit_sec, shuffle: !!test.shuffle });
}

function startTopic(user, topicId) {
  const topic = get('SELECT * FROM topics WHERE id=? AND active=1', topicId);
  if (!topic) notFound('Mavzu topilmadi');
  if (topic.grade !== user.grade) forbidden('Bu mavzu boshqa sinf uchun');
  const open = openAttempt(user.id, "mode='topic' AND topic_id=?", topic.id);
  if (open) return open.id;
  const S = settings.all();
  const rows = randomRows('topic_id=?', [topic.id], S.practice_count).sort((a, b) => a.difficulty - b.difficulty);
  return create(user, { mode: 'topic', topicId: topic.id, title: topic.title, rows, timeLimitSec: Math.max(60, rows.length * S.practice_sec_per_q) });
}

function startQuick(user) {
  const S = settings.all();
  const rows = randomRows('grade=? AND topic_id IN (SELECT id FROM topics WHERE active=1)', [user.grade], S.practice_count);
  return create(user, { mode: 'quick', title: 'Tezkor mashq', rows, timeLimitSec: Math.max(60, rows.length * S.practice_sec_per_q) });
}

// Xato qilingan va keyin to'g'ri yechilmagan savollar
function mistakeQuestions(userId, limit = 50) {
  return all(`SELECT q.*, MAX(aa.answered_at) last_wrong FROM attempt_answers aa
    JOIN test_attempts ta ON ta.id=aa.attempt_id JOIN questions q ON q.id=aa.question_id
    WHERE ta.user_id=? AND ta.finished_at IS NOT NULL AND aa.is_correct=0 AND q.active=1
      AND NOT EXISTS (SELECT 1 FROM attempt_answers a2 JOIN test_attempts t2 ON t2.id=a2.attempt_id
        WHERE t2.user_id=ta.user_id AND a2.question_id=aa.question_id AND a2.is_correct=1 AND t2.finished_at > ta.finished_at)
    GROUP BY q.id ORDER BY last_wrong DESC LIMIT ?`, userId, limit);
}

function startMistakes(user) {
  const S = settings.all();
  const rows = mistakeQuestions(user.id, S.practice_count);
  if (!rows.length) bad("Sizda o'rganilmagan xatolar yo'q. Barakalla! 🎉");
  return create(user, { mode: 'mistakes', title: 'Xatolar ustida ishlash', rows, timeLimitSec: Math.max(60, rows.length * S.practice_sec_per_q) });
}

// ---------------------------------------------------------------- holat va javoblar
function loadOwn(user, id) {
  const a = get('SELECT * FROM test_attempts WHERE id=?', id);
  if (!a || a.user_id !== user.id) notFound('Urinish topilmadi');
  return a;
}

const expired = (a) => !a.finished_at && now() > a.deadline_at + GRACE_MS;

function state(user, id) {
  let a = loadOwn(user, id);
  if (expired(a)) { finish(user, id); a = loadOwn(user, id); }
  if (a.finished_at) return { id: a.id, finished: true };
  const rows = all('SELECT pos, snapshot, view, answer FROM attempt_answers WHERE attempt_id=? ORDER BY pos', a.id);
  return {
    id: a.id, title: a.title, mode: a.mode, total: a.total, finished: false,
    started_at: a.started_at, deadline_at: a.deadline_at, server_now: now(),
    questions: rows.map((r) => {
      const snap = JSON.parse(r.snapshot), key = JSON.parse(r.view);
      return { pos: r.pos, ...clientView(snap, key) };
    }),
    answers: Object.fromEntries(rows.filter((r) => r.answer !== null).map((r) => [r.pos, JSON.parse(r.answer)])),
  };
}

// Snapshot + saqlangan aralashtirish kaliti → o'quvchi ko'radigan savol (javobsiz)
function clientView(snap, key) {
  const q = Q.parse(snap);
  const v = { kind: q.kind, text: q.text, image: q.image || null, difficulty: q.difficulty };
  if (q.kind === 'mcq') v.options = key.order.map((i) => q.data.options[i]);
  if (q.kind === 'number' || q.kind === 'expression') { if (q.data.expr) v.expr = q.data.expr; if (q.data.unit) v.unit = q.data.unit; }
  if (q.kind === 'sequence') v.items = q.data.items;
  if (q.kind === 'match') { v.left = q.data.left; v.right = key.right.map((i) => q.data.right[i]); }
  if (q.kind === 'compare') { v.left = q.data.left; v.right = q.data.right; }
  return v;
}

function save(user, id, pos, given) {
  const a = loadOwn(user, id);
  if (a.finished_at) throw new HttpError(409, 'Test allaqachon yakunlangan');
  if (now() > a.deadline_at + GRACE_MS) { finish(user, id); throw new HttpError(409, 'Vaqt tugadi. Test yakunlandi.'); }
  const row = get('SELECT * FROM attempt_answers WHERE attempt_id=? AND pos=?', a.id, Number(pos));
  if (!row) bad("Savol topilmadi");
  const snap = JSON.parse(row.snapshot), key = JSON.parse(row.view);
  const stored = Q.normalizeGiven(snap, key, given);
  run('UPDATE attempt_answers SET answer=?, is_correct=NULL, answered_at=? WHERE id=?', stored === null ? null : JSON.stringify(stored), now(), row.id);
  return { ok: true, pos: row.pos, saved: stored !== null };
}

// ---------------------------------------------------------------- yakunlash
function finish(user, id) {
  return tx(() => {
    const a = get('SELECT * FROM test_attempts WHERE id=?', id);
    if (!a || a.user_id !== user.id) notFound('Urinish topilmadi');
    if (a.finished_at) return { already: true, id: a.id };
    const t = now();
    const finishedAt = Math.min(t, a.deadline_at);
    const rows = all('SELECT * FROM attempt_answers WHERE attempt_id=? ORDER BY pos', a.id);
    let correct = 0, wrong = 0, skipped = 0, score = 0;
    for (const r of rows) {
      const snap = JSON.parse(r.snapshot), key = JSON.parse(r.view);
      const stored = r.answer === null ? null : JSON.parse(r.answer);
      const ok = Q.isCorrect(snap, key, stored);
      if (stored === null) skipped++; else if (ok) { correct++; score += snap.difficulty * 10; } else wrong++;
      run('UPDATE attempt_answers SET is_correct=? WHERE id=?', ok ? 1 : 0, r.id);
    }
    const total = rows.length;
    const percent = total ? Math.round((correct / total) * 1000) / 10 : 0;
    const stars = G.starsOf(percent);
    const mark = G.markOf(percent);
    const duration = Math.max(1, Math.round((finishedAt - a.started_at) / 1000));

    // XP: to'g'ri javob har doim rag'batlanadi; bir testni bugun qayta-qayta ishlash kamroq beradi (o'rganish uchun, "yig'ish" emas)
    const rw = reward(a, finishedAt);
    const answered = correct + wrong;
    let xp = answered ? Math.round(score / 2) + 10 + (percent >= 100 && total >= 5 ? 20 : 0) : 0;
    xp = correct ? Math.max(correct, Math.round(xp * rw.factor)) : Math.round(xp * rw.factor);

    // Yulduz va ball: har bir test/mavzu bo'yicha eng yaxshi natija hisobga olinadi
    let starInc = 0, scoreInc = 0;
    if (rw.best) {
      starInc = Math.max(0, stars - rw.prevStars);
      scoreInc = Math.max(0, score - rw.prevScore);
    }
    run(`UPDATE test_attempts SET finished_at=?, correct=?, wrong=?, skipped=?, percent=?, score=?, xp=?, stars=?, mark=?, duration_sec=? WHERE id=?`,
      finishedAt, correct, wrong, skipped, percent, score, xp, stars, mark, duration, a.id);

    const before = get('SELECT xp FROM users WHERE id=?', user.id).xp;
    G.addXp(user.id, xp, 'test', a.id);
    run('UPDATE users SET stars=stars+?, score=score+? WHERE id=?', starInc, scoreInc, user.id);
    G.touchActivity(user.id);
    const fin = get('SELECT * FROM test_attempts WHERE id=?', a.id);
    const achievements = G.checkAchievements(user.id, { attempt: fin });
    const after = get('SELECT xp FROM users WHERE id=?', user.id).xp;
    const lvB = G.levelOf(before), lvA = G.levelOf(after);
    let levelUp = null;
    if (lvA.index > lvB.index) {
      levelUp = lvA;
      notifications.push(user.id, 'level', `${lvA.icon} Yangi daraja: ${lvA.title}!`, 'Tabriklaymiz! Shu zaylda davom eting.');
    }
    return { id: a.id, achievements, levelUp, xpTotal: after };
  });
}

// ---------------------------------------------------------------- natija va tahlil
// Urinishning mukofot qoidasi (tugatishda ham, natija ekranidagi tushuntirishda ham shu ishlatiladi):
//  - bir xil test/mavzu o'sha kuni: 1-marta 100%, 2-marta 50%, keyin 25% (hech qachon 0 emas);
//  - tezkor mashq va xatolar ustida (har safar yangi savollar): kuniga 5 tagacha 100%, keyin 50%;
//  - ball va yulduz (test/mavzu): faqat shu test bo'yicha oldingi eng yaxshi natijadan oshgan qismi qo'shiladi.
const REPEAT = [1, 0.5, 0.25];
const PRACTICE_FULL = 5;
function reward(a, at) {
  const key = a.test_id ? ['test_id=?', a.test_id] : a.topic_id && a.mode === 'topic' ? ["mode='topic' AND topic_id=?", a.topic_id] : ['mode=?', a.mode];
  const from = dayStart(dayKey(at));
  const n = get(`SELECT COUNT(*) n FROM test_attempts WHERE user_id=? AND finished_at >= ? AND finished_at IS NOT NULL AND id<? AND ${key[0]}`, a.user_id, from, a.id, key[1]).n;
  const practice = a.mode === 'quick' || a.mode === 'mistakes';
  const factor = practice ? (n < PRACTICE_FULL ? 1 : 0.5) : REPEAT[Math.min(n, REPEAT.length - 1)];
  const best = a.mode === 'test' || a.mode === 'topic';
  const prev = best ? get(`SELECT COALESCE(MAX(stars),0) s, COALESCE(MAX(score),0) sc FROM test_attempts WHERE user_id=? AND finished_at IS NOT NULL AND id<? AND ${key[0]}`, a.user_id, a.id, key[1]) : { s: 0, sc: 0 };
  return { nth: n + 1, practice, factor, best, prevStars: prev.s, prevScore: prev.sc };
}

// Natija ekrani uchun: XP nega kamaygani va ball qanday qo'shilgani — bola "ball bermadi" deb o'ylamasligi uchun
function rewardNotes(a) {
  const rw = reward(a, a.finished_at);
  const notes = {};
  if (rw.factor < 1 && a.xp > 0) {
    notes.xp = rw.practice
      ? `Bugun ${rw.nth}-mashq — XP yarmi beriladi. Yangi testlar to'liq XP beradi! 🚀`
      : `Bu testni bugun ${rw.nth}-marta ishlayapsiz — XP ${Math.round(rw.factor * 100)}%. Boshqa testlarni ishlasangiz to'liq XP olasiz! 🚀`;
  }
  if (rw.best && a.score > 0) {
    notes.ball = a.score > rw.prevScore
      ? (rw.prevScore ? `🏆 Yangi rekord! +${a.score - rw.prevScore} ball` : `🏆 +${a.score} ball`)
      : `Rekordingiz: ${rw.prevScore} ball — undan oshsangiz ball qo'shiladi 💪`;
  }
  return notes;
}

function result(id, { userId = null, admin = false } = {}) {
  const a = get('SELECT * FROM test_attempts WHERE id=?', id);
  if (!a || (!admin && a.user_id !== userId)) notFound('Natija topilmadi');
  if (!a.finished_at) throw new HttpError(409, 'Test hali yakunlanmagan');
  const rows = all(`SELECT aa.*, t.title topic_title FROM attempt_answers aa LEFT JOIN topics t ON t.id=aa.topic_id
    WHERE aa.attempt_id=? ORDER BY aa.pos`, a.id);
  const review = rows.map((r) => {
    const snap = JSON.parse(r.snapshot), key = JSON.parse(r.view);
    const q = Q.parse(snap);
    const stored = r.answer === null ? null : JSON.parse(r.answer);
    const d = Q.describe(snap, key, stored);
    const solution = q.kind === 'mcq' ? { index: key.order.indexOf(q.answer.index) }
      : q.kind === 'match' ? { right: q.data.left.map((_, i) => key.right.indexOf(i)) }
        : q.kind === 'compare' ? { sign: q.answer.sign } : { values: q.answer.values };
    return {
      pos: r.pos, ...clientView(snap, key), topic: r.topic_title, answer: stored, correct: !!r.is_correct, skipped: stored === null,
      user_text: d.user, correct_text: d.correct, solution, explanation: q.explanation || '', steps: q.steps,
    };
  });
  const lv = G.motivation(a.percent);
  return {
    id: a.id, title: a.title, mode: a.mode, test_id: a.test_id, topic_id: a.topic_id,
    total: a.total, correct: a.correct, wrong: a.wrong, skipped: a.skipped, percent: a.percent, score: a.score, max_score: a.max_score,
    xp: a.xp, notes: rewardNotes(a), stars: a.stars, mark: a.mark, duration_sec: a.duration_sec, time_limit_sec: Math.round((a.deadline_at - a.started_at) / 1000),
    started_at: a.started_at, finished_at: a.finished_at, motivation: lv, review,
  };
}

function history(userId, limit = 50) {
  return all(`SELECT id, title, mode, total, correct, percent, score, stars, mark, xp, duration_sec, finished_at FROM test_attempts
    WHERE user_id=? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT ?`, userId, limit);
}

// O'quvchi sinfidagi faol testlar va uning natijalari
function testsFor(user) {
  return all(`SELECT t.id, t.title, t.description, t.grade, t.topic_id, tp.title topic_title, t.time_limit_sec, t.difficulty,
      MIN(t.question_count, (SELECT COUNT(*) FROM test_questions tq JOIN questions q ON q.id=tq.question_id
        WHERE tq.test_id=t.id AND q.active=1)) n,
      (SELECT COUNT(*) FROM test_attempts a WHERE a.test_id=t.id AND a.user_id=? AND a.finished_at IS NOT NULL) attempts,
      (SELECT MAX(percent) FROM test_attempts a WHERE a.test_id=t.id AND a.user_id=? AND a.finished_at IS NOT NULL) best,
      (SELECT MAX(stars) FROM test_attempts a WHERE a.test_id=t.id AND a.user_id=? AND a.finished_at IS NOT NULL) best_stars,
      (SELECT a.id FROM test_attempts a WHERE a.test_id=t.id AND a.user_id=? AND a.finished_at IS NULL AND a.deadline_at > ?) open_id
    FROM tests t LEFT JOIN topics tp ON tp.id=t.topic_id
    WHERE ${OPEN_SQL} AND t.status='active' ORDER BY t.created_at DESC`, user.id, user.id, user.id, user.id, now(), user.grade)
    .filter((t) => t.n > 0); // tasdiqlangan savoli yo'q test o'quvchiga ko'rinmaydi
}

function topicsFor(user) {
  return all(`SELECT t.id, t.title, t.description, t.icon, t.category,
      (SELECT COUNT(*) FROM questions q WHERE q.topic_id=t.id AND q.active=1) n,
      (SELECT COUNT(*) FROM attempt_answers aa JOIN test_attempts ta ON ta.id=aa.attempt_id
        WHERE ta.user_id=? AND aa.topic_id=t.id AND ta.finished_at IS NOT NULL) answered,
      (SELECT COUNT(*) FROM attempt_answers aa JOIN test_attempts ta ON ta.id=aa.attempt_id
        WHERE ta.user_id=? AND aa.topic_id=t.id AND ta.finished_at IS NOT NULL AND aa.is_correct=1) right_n,
      (SELECT MAX(stars) FROM test_attempts a WHERE a.user_id=? AND a.mode='topic' AND a.topic_id=t.id AND a.finished_at IS NOT NULL) best_stars
    FROM topics t WHERE t.grade=? AND t.active=1 ORDER BY t.sort, t.id`, user.id, user.id, user.id, user.grade)
    .map((t) => ({ ...t, mastery: t.answered ? Math.round((t.right_n / t.answered) * 100) : 0 }));
}

// Muddati o'tib ketgan, lekin yakunlanmagan urinishlar (ilova yopilib qolgan) — avtomatik yakunlanadi
function finishStale() {
  const rows = all('SELECT ta.id, ta.user_id FROM test_attempts ta WHERE ta.finished_at IS NULL AND ta.deadline_at < ? LIMIT 200', now() - 60e3);
  for (const r of rows) {
    try { finish({ id: r.user_id }, r.id); } catch (e) { console.error('[attempts] finishStale', r.id, e.message); }
  }
  return rows.length;
}

module.exports = { OPEN_SQL, openFor, startTest, startTopic, startQuick, startMistakes, mistakeQuestions, state, save, finish, result, history, testsFor, topicsFor, finishStale, clientView };
