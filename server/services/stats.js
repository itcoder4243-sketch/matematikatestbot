// Admin statistikasi va hisobotlar (sinf / mavzu / o'quvchi kesimida, kunlik / haftalik / oylik).
'use strict';
const { get, all } = require('../database/db');
const { now, dayKey, dayStart, addDays, weekStartKey } = require('../utils/time');
const { bad } = require('../utils/http');
const { publicName } = require('./leaderboard');

function overview() {
  const today = dayStart();
  const r = (x) => (x == null ? null : Math.round(x * 10) / 10);
  const totals = get(`SELECT
      (SELECT COUNT(*) FROM users WHERE grade IS NOT NULL) students,
      (SELECT COUNT(*) FROM users WHERE blocked=1) blocked,
      (SELECT COUNT(DISTINCT user_id) FROM test_attempts WHERE started_at >= ?) active_today_tests,
      (SELECT COUNT(*) FROM users WHERE last_seen_at >= ?) seen_today,
      (SELECT COUNT(*) FROM tests) tests_total,
      (SELECT COUNT(*) FROM tests WHERE status='active') tests_active,
      (SELECT COUNT(*) FROM questions WHERE active=1) questions,
      (SELECT COUNT(*) FROM test_attempts WHERE finished_at IS NOT NULL) attempts_total,
      (SELECT COUNT(*) FROM test_attempts WHERE finished_at >= ?) attempts_today,
      (SELECT AVG(percent) FROM test_attempts WHERE finished_at IS NOT NULL) avg_percent,
      (SELECT AVG(percent) FROM test_attempts WHERE finished_at >= ?) avg_today`, today, today, today, today);
  const byGrade = all(`SELECT c.id grade, c.name,
      (SELECT COUNT(*) FROM users u WHERE u.grade=c.id) students,
      (SELECT COUNT(*) FROM test_attempts a WHERE a.grade=c.id AND a.finished_at >= ?) attempts_7d,
      (SELECT AVG(percent) FROM test_attempts a WHERE a.grade=c.id AND a.finished_at IS NOT NULL) avg_percent
    FROM classes c ORDER BY c.id`, now() - 7 * 864e5).map((g) => ({ ...g, avg_percent: r(g.avg_percent) }));
  const mostActive = [...byGrade].sort((a, b) => b.attempts_7d - a.attempts_7d)[0];
  const hardTopics = all(`SELECT t.id, t.title, t.grade, COUNT(*) answered, SUM(aa.is_correct=0) wrong,
      ROUND(100.0 * SUM(aa.is_correct=0) / COUNT(*), 1) wrong_pct
    FROM attempt_answers aa JOIN topics t ON t.id=aa.topic_id JOIN test_attempts ta ON ta.id=aa.attempt_id
    WHERE ta.finished_at IS NOT NULL GROUP BY t.id HAVING COUNT(*) >= 5 ORDER BY wrong_pct DESC, answered DESC LIMIT 8`);
  // So'nggi 14 kun faolligi
  const from = addDays(dayKey(), -13);
  const daily = all(`SELECT day, COUNT(DISTINCT user_id) users FROM xp_log WHERE day >= ? GROUP BY day`, from);
  const dmap = new Map(daily.map((d) => [d.day, d.users]));
  const att = all(`SELECT finished_at FROM test_attempts WHERE finished_at >= ?`, dayStart(from));
  const amap = new Map();
  for (const a of att) { const k = dayKey(a.finished_at); amap.set(k, (amap.get(k) || 0) + 1); }
  const activity = [...Array(14)].map((_, i) => { const day = addDays(from, i); return { day, users: dmap.get(day) || 0, attempts: amap.get(day) || 0 }; });
  return {
    ...totals, avg_percent: r(totals.avg_percent), avg_today: r(totals.avg_today),
    active_today: Math.max(totals.active_today_tests, totals.seen_today),
    most_active_grade: mostActive && mostActive.attempts_7d ? mostActive : null,
    by_grade: byGrade, hard_topics: hardTopics, activity,
  };
}

function periodRange(period, from, to) {
  if (period === 'custom') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '')) bad('Sanalarni kiriting');
    return { start: dayStart(from), end: dayStart(addDays(to, 1)), label: `${from} — ${to}` };
  }
  const today = dayKey();
  if (period === 'day') return { start: dayStart(today), end: now() + 1, label: `${today} (bugun)` };
  if (period === 'week') { const w = weekStartKey(); return { start: dayStart(w), end: now() + 1, label: `${w} dan (shu hafta)` }; }
  if (period === 'month') { const m = today.slice(0, 8) + '01'; return { start: dayStart(m), end: now() + 1, label: `${today.slice(0, 7)} (shu oy)` }; }
  return { start: 0, end: now() + 1, label: 'Barcha vaqt' };
}

const round1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

// Hisobot: { title, period, columns, rows }
function report({ by = 'grade', period = 'week', grade = null, from, to }) {
  const { start, end, label } = periodRange(period, from, to);
  const g = grade ? Number(grade) : null;
  if (by === 'grade') {
    const rows = all(`SELECT c.name, COUNT(DISTINCT a.user_id) students, COUNT(a.id) attempts,
        AVG(a.percent) avg, SUM(a.correct) correct, SUM(a.total) total, MAX(a.percent) best
      FROM classes c LEFT JOIN test_attempts a ON a.grade=c.id AND a.finished_at >= ? AND a.finished_at < ?
      WHERE (? IS NULL OR c.id=?) GROUP BY c.id ORDER BY c.id`, start, end, g, g);
    return { title: 'Sinflar kesimida natijalar', period: label,
      columns: ['Sinf', "Ishtirokchi", 'Testlar', "O'rtacha %", "To'g'ri / jami", 'Eng yaxshi %'],
      rows: rows.map((r) => [r.name, r.students, r.attempts, round1(r.avg) ?? '—', `${r.correct || 0} / ${r.total || 0}`, round1(r.best) ?? '—']) };
  }
  if (by === 'topic') {
    const rows = all(`SELECT t.grade, t.title, COUNT(aa.id) answered, SUM(aa.is_correct) right_n, COUNT(DISTINCT ta.user_id) students
      FROM topics t JOIN attempt_answers aa ON aa.topic_id=t.id JOIN test_attempts ta ON ta.id=aa.attempt_id
      WHERE ta.finished_at >= ? AND ta.finished_at < ? AND (? IS NULL OR t.grade=?)
      GROUP BY t.id ORDER BY t.grade, t.sort, t.id`, start, end, g, g);
    return { title: 'Mavzular kesimida o\'zlashtirish', period: label,
      columns: ['Sinf', 'Mavzu', "O'quvchi", 'Javoblar', "To'g'ri", "O'zlashtirish %"],
      rows: rows.map((r) => [r.grade, r.title, r.students, r.answered, r.right_n, r.answered ? round1((100 * r.right_n) / r.answered) : '—']) };
  }
  if (by === 'student') {
    const rows = all(`SELECT u.id, u.first_name, u.last_name, u.display_name, u.grade, COUNT(a.id) attempts, AVG(a.percent) avg,
        SUM(a.correct) correct, SUM(a.total) total, SUM(a.xp) xp
      FROM users u JOIN test_attempts a ON a.user_id=u.id AND a.finished_at >= ? AND a.finished_at < ?
      WHERE (? IS NULL OR u.grade=?) GROUP BY u.id ORDER BY avg DESC, xp DESC LIMIT 300`, start, end, g, g);
    return { title: "O'quvchilar kesimida natijalar", period: label,
      columns: ['№', "O'quvchi", 'Sinf', 'Testlar', "O'rtacha %", "To'g'ri / jami", 'XP'],
      rows: rows.map((r, i) => [i + 1, publicName(r), r.grade, r.attempts, round1(r.avg), `${r.correct} / ${r.total}`, r.xp]) };
  }
  bad("Hisobot turi noto'g'ri");
}

// Hisobotni Telegram'ga nusxalash uchun matn
function reportText(rep) {
  const lines = [`📊 ${rep.title}`, `🗓 ${rep.period}`, ''];
  if (!rep.rows.length) lines.push("Bu davrda natijalar yo'q.");
  for (const r of rep.rows.slice(0, 60)) lines.push(r.map((v, i) => (i === 0 ? v : `${rep.columns[i]}: ${v}`)).join(' · '));
  if (rep.rows.length > 60) lines.push(`… va yana ${rep.rows.length - 60} qator`);
  lines.push('', 'PRESIDENT SCHOOL MATHEMATICS');
  return lines.join('\n');
}

module.exports = { overview, report, reportText, periodRange };
