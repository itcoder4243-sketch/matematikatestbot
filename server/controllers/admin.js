// Admin API (Telegram Mini App ichidagi admin panel uchun). Har bir o'zgartiruvchi amal audit jurnaliga yoziladi.
'use strict';
const { route } = require('../api/router');
const { get, all, run, tx } = require('../database/db');
const { bad, notFound, HttpError } = require('../utils/http');
const { now } = require('../utils/time');
const V = require('../validators');
const sheets = require('../utils/sheets');
const audit = require('../services/audit');
const admins = require('../services/admins');
const settings = require('../services/settings');
const access = require('../services/access');
const subscription = require('../services/subscription');
const sessions = require('../auth/sessions');
const G = require('../services/gamification');
const A = require('../services/attempts');
const bank = require('../services/questionbank');
const Q = require('../services/questions');
const daily = require('../services/daily');
const testfile = require('../services/testfile');
const stats = require('../services/stats');
const leaderboard = require('../services/leaderboard');
const notifications = require('../services/notifications');
const backup = require('../services/backup');
const files = require('../services/files');
const bot = require('../bot/bot');
const quiz = require('../bot/quiz');
const { tg } = require('../bot/telegram-api');

const ADMIN = { auth: 'admin' }, SUPER = { auth: 'super' };
const L = (ctx, action, target, details) => audit.log(ctx.admin, action, target, details, ctx.ip);
const stamp = () => new Date().toISOString().slice(0, 10);

route('GET', '/api/admin/me', ({ user, admin }) => ({
  tg_id: admin.tg_id, role: admin.role, name: leaderboard.publicName(user), photo_url: user.photo_url,
  classes: all('SELECT id, name, title, color FROM classes ORDER BY sort'), kinds: Q.KINDS,
}), ADMIN);

route('GET', '/api/admin/overview', () => stats.overview(), ADMIN);

// ---------------------------------------------------------------- o'quvchilar
route('GET', '/api/admin/students', ({ query }) => {
  const q = String(query.get('q') || '').trim().slice(0, 80);
  const grade = V.grade(query.get('grade'), true);
  const status = query.get('status');
  const page = Math.max(1, Number(query.get('page')) || 1), size = 40;
  const w = ['1=1'], p = [];
  if (grade) { w.push('u.grade=?'); p.push(grade); }
  if (status === 'blocked') w.push('u.blocked=1');
  if (status === 'nograde') w.push('u.grade IS NULL');
  if (status === 'active7') { w.push('u.last_seen_at >= ?'); p.push(now() - 7 * 864e5); }
  if (q) {
    w.push("(u.tg_id=? OR lower(COALESCE(u.display_name,'') || ' ' || COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'') || ' ' || COALESCE(u.username,'')) LIKE ?)");
    p.push(Number(q.replace(/^@/, '')) || -1, `%${q.replace(/^@/, '').toLowerCase()}%`);
  }
  const where = w.join(' AND ');
  const total = get(`SELECT COUNT(*) n FROM users u WHERE ${where}`, ...p).n;
  const rows = all(`SELECT u.id, u.tg_id, u.first_name, u.last_name, u.display_name, u.username, u.photo_url, u.grade, u.blocked, u.xp, u.stars, u.streak,
      u.last_seen_at, u.created_at, (SELECT COUNT(*) FROM test_attempts a WHERE a.user_id=u.id AND a.finished_at IS NOT NULL) tests,
      (SELECT AVG(percent) FROM test_attempts a WHERE a.user_id=u.id AND a.finished_at IS NOT NULL) avg,
      (SELECT role FROM admins ad WHERE ad.tg_id=u.tg_id) role
    FROM users u WHERE ${where} ORDER BY u.last_seen_at DESC NULLS LAST, u.id DESC LIMIT ? OFFSET ?`, ...p, size, (page - 1) * size);
  return { total, page, size, rows: rows.map((r) => ({ ...r, avg: r.avg == null ? null : Math.round(r.avg * 10) / 10 })) };
}, ADMIN);

route('GET', '/api/admin/students/:id', ({ params }) => {
  const u = get('SELECT * FROM users WHERE id=?', V.id(params.id));
  if (!u) notFound("O'quvchi topilmadi");
  const fakeUser = { id: u.id, grade: u.grade };
  return {
    user: { ...u, level: G.levelOf(u.xp), rank: leaderboard.overallRank(u.id), role: admins.roleOf(u.tg_id) },
    history: A.history(u.id, 50),
    topics: u.grade ? A.topicsFor(fakeUser) : [],
    achievements: G.achievementsFor(u.id).filter((a) => a.earned_at),
    daily: get('SELECT COUNT(*) n, COALESCE(SUM(is_correct),0) c FROM daily_answers WHERE user_id=?', u.id),
  };
}, ADMIN);

route('PATCH', '/api/admin/students/:id', (ctx) => {
  const id = V.id(ctx.params.id), b = ctx.body;
  const u = get('SELECT * FROM users WHERE id=?', id);
  if (!u) notFound("O'quvchi topilmadi");
  const ch = {};
  if ('display_name' in b) ch.display_name = V.str(b.display_name, { max: 80, name: 'Ism' }) || null;
  if ('grade' in b) ch.grade = V.grade(b.grade);
  if ('blocked' in b) {
    ch.blocked = V.bool(b.blocked) ? 1 : 0;
    if (ch.blocked && admins.roleOf(u.tg_id)) bad('Adminni bloklab bo\'lmaydi — avval adminlikdan chiqaring');
  }
  if (!Object.keys(ch).length) bad("O'zgarish yo'q");
  tx(() => {
    for (const [k, v] of Object.entries(ch)) run(`UPDATE users SET ${k}=? WHERE id=?`, v, id); // k — faqat yuqoridagi ruxsat etilgan ustunlar
    if (ch.blocked) sessions.revokeUser(id);
  });
  L(ctx, 'student.update', id, ch);
  return { ok: true };
}, ADMIN);

// Reytingni boshqarish: qo'lda XP qo'shish/ayirish (sababi bilan, auditga yoziladi)
route('POST', '/api/admin/students/:id/xp', (ctx) => {
  const id = V.id(ctx.params.id);
  const amount = V.int(ctx.body.amount, { min: -5000, max: 5000, name: 'XP' });
  const reason = V.str(ctx.body.reason, { min: 3, max: 200, name: 'Sabab' });
  const u = get('SELECT xp FROM users WHERE id=?', id);
  if (!u) notFound("O'quvchi topilmadi");
  if (!amount) bad('XP 0 bo\'lmasligi kerak');
  const delta = Math.max(-u.xp, amount); // XP manfiy bo'lib qolmasin
  tx(() => {
    G.addXp(id, delta, 'admin');
    if (delta > 0) notifications.push(id, 'xp', `🎁 Ustozingiz sizga +${delta} XP berdi`, reason);
  });
  L(ctx, 'student.xp', id, { amount: delta, reason });
  return { ok: true, xp: u.xp + delta };
}, ADMIN);

// ---------------------------------------------------------------- mavzular
route('GET', '/api/admin/topics', ({ query }) => {
  const g = V.grade(query.get('grade'), true);
  return all(`SELECT t.*, (SELECT COUNT(*) FROM questions q WHERE q.topic_id=t.id) questions,
      (SELECT COUNT(*) FROM questions q WHERE q.topic_id=t.id AND q.active=1) active_questions
    FROM topics t WHERE (? IS NULL OR t.grade=?) ORDER BY t.grade, t.sort, t.id`, g, g);
}, ADMIN);

function topicFields(b) {
  return {
    grade: V.grade(b.grade), title: V.str(b.title, { min: 2, max: 120, name: 'Mavzu nomi' }),
    description: V.str(b.description, { max: 500, name: 'Tavsif', optional: true }) || null,
    icon: V.str(b.icon, { max: 8, name: 'Belgi', optional: true }) || '📘',
    category: ['numbers', 'arithmetic', 'logic', 'geometry', 'text', 'pattern', 'fraction', 'equation', 'measure', 'olympiad'].includes(b.category) ? b.category : 'arithmetic',
    sort: V.int(b.sort ?? 0, { min: 0, max: 999, name: 'Tartib' }), active: b.active === undefined ? 1 : (V.bool(b.active) ? 1 : 0),
  };
}

route('POST', '/api/admin/topics', (ctx) => {
  const f = topicFields(ctx.body);
  const r = run('INSERT INTO topics(subject_id, grade, title, description, icon, category, sort, active, created_at) VALUES(1,?,?,?,?,?,?,?,?)',
    f.grade, f.title, f.description, f.icon, f.category, f.sort, f.active, now());
  L(ctx, 'topic.create', r.lastInsertRowid, f);
  return get('SELECT * FROM topics WHERE id=?', r.lastInsertRowid);
}, ADMIN);

route('PATCH', '/api/admin/topics/:id', (ctx) => {
  const id = V.id(ctx.params.id);
  const t = get('SELECT * FROM topics WHERE id=?', id);
  if (!t) notFound('Mavzu topilmadi');
  const f = topicFields({ ...t, ...ctx.body });
  if (f.grade !== t.grade && get('SELECT 1 FROM questions WHERE topic_id=?', id)) bad("Bu mavzuda savollar bor — sinfini o'zgartirib bo'lmaydi");
  run('UPDATE topics SET grade=?, title=?, description=?, icon=?, category=?, sort=?, active=? WHERE id=?', f.grade, f.title, f.description, f.icon, f.category, f.sort, f.active, id);
  L(ctx, 'topic.update', id, f);
  return get('SELECT * FROM topics WHERE id=?', id);
}, ADMIN);

route('DELETE', '/api/admin/topics/:id', (ctx) => {
  const id = V.id(ctx.params.id);
  if (!get('SELECT 1 FROM topics WHERE id=?', id)) notFound('Mavzu topilmadi');
  const n = get('SELECT COUNT(*) n FROM questions WHERE topic_id=?', id).n;
  if (n) bad(`Bu mavzuda ${n} ta savol bor. Avval savollarni boshqa mavzuga o'tkazing yoki o'chiring (yoki mavzuni faolsizlantiring).`);
  run('DELETE FROM topics WHERE id=?', id);
  L(ctx, 'topic.delete', id);
  return { ok: true };
}, ADMIN);

// ---------------------------------------------------------------- testlar
const testRow = (id) => get(`SELECT t.*, tp.title topic_title,
    (SELECT COUNT(*) FROM test_questions tq WHERE tq.test_id=t.id) attached,
    (SELECT COUNT(*) FROM test_questions tq JOIN questions q ON q.id=tq.question_id WHERE tq.test_id=t.id AND q.active=1) attached_active,
    (SELECT COUNT(*) FROM test_attempts a WHERE a.test_id=t.id AND a.finished_at IS NOT NULL) attempts,
    (SELECT AVG(percent) FROM test_attempts a WHERE a.test_id=t.id AND a.finished_at IS NOT NULL) avg
  FROM tests t LEFT JOIN topics tp ON tp.id=t.topic_id WHERE t.id=?`, id);
const withGrades = (t) => t && { ...t, grades: String(t.open_grades || t.grade).split(',').map(Number) };

route('GET', '/api/admin/tests', ({ query }) => {
  const g = V.grade(query.get('grade'), true);
  return all('SELECT id FROM tests WHERE (? IS NULL OR grade=?) ORDER BY grade, created_at DESC', g, g).map((r) => withGrades(testRow(r.id)));
}, ADMIN);

route('GET', '/api/admin/tests/:id', ({ params }) => {
  const t = withGrades(testRow(V.id(params.id)));
  if (!t) notFound('Test topilmadi');
  t.questions = all(`SELECT q.id, q.kind, q.text, q.difficulty, q.active, tp.title topic_title, tq.pos FROM test_questions tq
    JOIN questions q ON q.id=tq.question_id LEFT JOIN topics tp ON tp.id=q.topic_id WHERE tq.test_id=? ORDER BY tq.pos, q.id`, t.id);
  return t;
}, ADMIN);

function testFields(b) {
  const f = {
    title: V.str(b.title, { min: 2, max: 150, name: 'Test nomi' }),
    description: V.str(b.description, { max: 1000, name: 'Tavsif', optional: true }) || null,
    grade: V.grade(b.grade),
    topic_id: b.topic_id ? V.id(b.topic_id, 'Mavzu') : null,
    question_count: V.int(b.question_count, { min: 1, max: 100, name: 'Savollar soni' }),
    time_limit_sec: V.int(b.time_limit_sec, { min: 30, max: 14400, name: 'Vaqt' }),
    difficulty: b.difficulty ? V.int(b.difficulty, { min: 1, max: 3, name: 'Murakkablik' }) : null,
    status: V.oneOf(b.status || 'draft', ['draft', 'active', 'closed'], 'Holat'),
    shuffle: b.shuffle === undefined ? 1 : (V.bool(b.shuffle) ? 1 : 0),
  };
  // Qaysi sinflarga ochiq: massiv yoki '1,2,3' qatori; testning o'z sinfi doim kiradi
  const og = Array.isArray(b.open_grades) ? b.open_grades : b.open_grades ? String(b.open_grades).split(',') : [];
  const set = new Set([f.grade, ...og.map((x) => V.grade(x))]);
  f.open_grades = set.size > 1 ? [...set].sort().join(',') : null;
  if (f.topic_id) {
    const tp = get('SELECT grade FROM topics WHERE id=?', f.topic_id);
    if (!tp) bad('Mavzu topilmadi');
    if (tp.grade !== f.grade) bad('Mavzu boshqa sinfga tegishli');
  }
  return f;
}

function assertActivatable(id, status) {
  if (status !== 'active') return;
  const n = get('SELECT COUNT(*) n FROM test_questions tq JOIN questions q ON q.id=tq.question_id WHERE tq.test_id=? AND q.active=1', id).n;
  if (!n) bad("Testni faollashtirish uchun unga kamida bitta tasdiqlangan savol biriktiring");
}

route('POST', '/api/admin/tests', (ctx) => {
  const f = testFields({ ...ctx.body, status: ctx.body.status === 'active' ? 'draft' : ctx.body.status }); // yangi test savolsiz — faol bo'la olmaydi
  const r = run(`INSERT INTO tests(title, description, grade, topic_id, question_count, time_limit_sec, difficulty, status, shuffle, open_grades, created_by, created_at, updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`, f.title, f.description, f.grade, f.topic_id, f.question_count, f.time_limit_sec, f.difficulty, f.status, f.shuffle, f.open_grades, ctx.admin.tg_id, now(), now());
  L(ctx, 'test.create', r.lastInsertRowid, f);
  return withGrades(testRow(r.lastInsertRowid));
}, ADMIN);

route('PATCH', '/api/admin/tests/:id', (ctx) => {
  const id = V.id(ctx.params.id);
  const t = get('SELECT * FROM tests WHERE id=?', id);
  if (!t) notFound('Test topilmadi');
  const f = testFields({ ...t, ...ctx.body });
  if (f.grade !== t.grade && get('SELECT 1 FROM test_questions WHERE test_id=?', id)) bad("Testga savollar biriktirilgan — sinfini o'zgartirib bo'lmaydi");
  assertActivatable(id, f.status);
  run(`UPDATE tests SET title=?, description=?, grade=?, topic_id=?, question_count=?, time_limit_sec=?, difficulty=?, status=?, shuffle=?, open_grades=?, updated_at=? WHERE id=?`,
    f.title, f.description, f.grade, f.topic_id, f.question_count, f.time_limit_sec, f.difficulty, f.status, f.shuffle, f.open_grades, now(), id);
  L(ctx, 'test.update', id, f);
  return withGrades(testRow(id));
}, ADMIN);

route('DELETE', '/api/admin/tests/:id', (ctx) => {
  const id = V.id(ctx.params.id);
  if (!get('SELECT 1 FROM tests WHERE id=?', id)) notFound('Test topilmadi');
  // Faqat shu testga biriktirilgan savollar boshqa testga ega bo'lmay qoladi — ular qoralamaga o'tadi
  tx(() => {
    const orphans = all(`SELECT question_id FROM test_questions WHERE test_id=? AND question_id NOT IN
      (SELECT question_id FROM test_questions WHERE test_id<>?)`, id, id).map((r) => r.question_id);
    run('DELETE FROM tests WHERE id=?', id);
    for (const q of orphans) run('UPDATE questions SET active=0, updated_at=? WHERE id=?', now(), q);
  });
  L(ctx, 'test.delete', id);
  return { ok: true };
}, ADMIN);

// Mavjud savollarni testga biriktirish / ajratish / tartiblash
route('POST', '/api/admin/tests/:id/questions', (ctx) => {
  const id = V.id(ctx.params.id);
  const t = get('SELECT * FROM tests WHERE id=?', id);
  if (!t) notFound('Test topilmadi');
  const ids = (ctx.body.question_ids || []).map(Number).filter(Number.isInteger).slice(0, 500);
  let n = 0;
  tx(() => {
    let pos = get('SELECT COALESCE(MAX(pos),0) p FROM test_questions WHERE test_id=?', id).p;
    for (const qid of ids) {
      const q = get('SELECT grade FROM questions WHERE id=?', qid);
      if (!q) continue;
      if (q.grade !== t.grade) bad(`Savol #${qid} boshqa sinf uchun`);
      n += Number(run('INSERT OR IGNORE INTO test_questions(test_id, question_id, pos) VALUES(?,?,?)', id, qid, ++pos).changes);
    }
  });
  L(ctx, 'test.attach', id, { ids });
  return { added: n };
}, ADMIN);

route('DELETE', '/api/admin/tests/:id/questions/:qid', (ctx) => {
  const id = V.id(ctx.params.id), qid = V.id(ctx.params.qid);
  if (get('SELECT COUNT(*) n FROM test_questions WHERE question_id=?', qid).n <= 1 && get('SELECT 1 FROM test_questions WHERE test_id=? AND question_id=?', id, qid)) {
    bad("Savol kamida bitta testga biriktirilgan bo'lishi kerak. Avval boshqa testga biriktiring yoki savolni o'chiring.");
  }
  run('DELETE FROM test_questions WHERE test_id=? AND question_id=?', id, qid);
  L(ctx, 'test.detach', id, { qid });
  return { ok: true };
}, ADMIN);

route('POST', '/api/admin/tests/:id/reorder', (ctx) => {
  const id = V.id(ctx.params.id);
  const order = (ctx.body.order || []).map(Number).filter(Number.isInteger);
  tx(() => order.forEach((qid, i) => run('UPDATE test_questions SET pos=? WHERE test_id=? AND question_id=?', i + 1, id, qid)));
  return { ok: true };
}, ADMIN);

// ---------------------------------------------------------------- savollar bazasi
route('GET', '/api/admin/questions', ({ query }) => bank.list(Object.fromEntries(query)), ADMIN);
route('GET', '/api/admin/questions/:id', ({ params }) => bank.getOne(V.id(params.id)), ADMIN);
route('POST', '/api/admin/questions', (ctx) => {
  const q = bank.create(ctx.admin, ctx.body);
  L(ctx, 'question.create', q.id, { grade: q.grade, topic_id: q.topic_id, active: q.active });
  return q;
}, ADMIN);
route('PUT', '/api/admin/questions/:id', (ctx) => {
  const q = bank.update(ctx.admin, V.id(ctx.params.id), ctx.body);
  L(ctx, 'question.update', q.id, { active: q.active });
  return q;
}, ADMIN);
route('DELETE', '/api/admin/questions/:id', (ctx) => {
  bank.remove(V.id(ctx.params.id));
  L(ctx, 'question.delete', ctx.params.id);
  return { ok: true };
}, ADMIN);
// Tasdiqlash (active=true) yoki faolsizlantirish (active=false), bir nechtasini birdan
route('POST', '/api/admin/questions/status', (ctx) => {
  const n = bank.setActive(ctx.admin, ctx.body.ids, V.bool(ctx.body.active));
  L(ctx, V.bool(ctx.body.active) ? 'question.approve' : 'question.deactivate', null, { ids: ctx.body.ids, changed: n });
  return { changed: n };
}, ADMIN);

route('POST', '/api/admin/questions/import/preview', ({ body }) => bank.importPreview(body), { auth: 'admin', body: 12e6 });
route('POST', '/api/admin/questions/import/commit', (ctx) => {
  const r = bank.importCommit(ctx.admin, ctx.body);
  L(ctx, 'question.import', null, { imported: r.imported, skipped: r.skipped, file: String(ctx.body.name || '').slice(0, 100) });
  return r;
}, { auth: 'admin', body: 12e6 });

function sheetFile(rows, format, base) {
  if (format === 'xlsx') return { url: files.put(sheets.toXlsx(rows), `${base}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') };
  return { url: files.put(Buffer.from(sheets.toCsv(rows), 'utf8'), `${base}.csv`, 'text/csv; charset=utf-8') };
}
route('POST', '/api/admin/questions/export', (ctx) => {
  L(ctx, 'question.export', null, ctx.body);
  return sheetFile(bank.exportRows({ grade: V.grade(ctx.body.grade, true), topic_id: ctx.body.topic_id ? V.id(ctx.body.topic_id) : null }), ctx.body.format, `savollar-${stamp()}`);
}, ADMIN);
route('POST', '/api/admin/questions/template', ({ body }) => sheetFile(bank.templateRows(), body.format, 'savollar-shablon'), ADMIN);

// ---------------------------------------------------------------- bitta test = bitta fayl (import, eksport, shablon)
route('POST', '/api/admin/tests/import/preview', ({ body }) => testfile.preview(body), { auth: 'admin', body: 12e6 });
route('POST', '/api/admin/tests/import/commit', (ctx) => {
  const r = testfile.commit(ctx.admin, ctx.body);
  L(ctx, 'test.import_file', r.test_id, { ...r, file: String(ctx.body.name || '').slice(0, 100) });
  return r;
}, { auth: 'admin', body: 12e6 });
const fileBase = (s) => String(s).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'test';
route('POST', '/api/admin/tests/:id/export', (ctx) => {
  const r = testfile.exportRows(V.id(ctx.params.id));
  if (!r) notFound('Test topilmadi');
  L(ctx, 'test.export', r.test.id, { format: ctx.body.format });
  if (ctx.body.format === 'xlsx') return { url: files.put(sheets.toXlsx(r.rows, 'Test'), `${fileBase(r.test.title)}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') };
  return sheetFile(r.rows, 'csv', fileBase(r.test.title));
}, ADMIN);
route('POST', '/api/admin/tests/template', ({ body }) => {
  const t = testfile.templateRows();
  if (body.format === 'xlsx') return { url: files.put(sheets.toXlsx(t.rows, 'Test', [{ name: "Qo'llanma", rows: t.guide }]), 'test-shablon.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') };
  return sheetFile(t.rows, 'csv', 'test-shablon');
}, ADMIN);

// ---------------------------------------------------------------- natijalar
route('GET', '/api/admin/attempts', ({ query }) => {
  const g = V.grade(query.get('grade'), true);
  const testId = query.get('test_id') ? V.id(query.get('test_id')) : null;
  const userId = query.get('user_id') ? V.id(query.get('user_id')) : null;
  const page = Math.max(1, Number(query.get('page')) || 1), size = 40;
  const w = 'a.finished_at IS NOT NULL AND (? IS NULL OR a.grade=?) AND (? IS NULL OR a.test_id=?) AND (? IS NULL OR a.user_id=?)';
  const p = [g, g, testId, testId, userId, userId];
  const total = get(`SELECT COUNT(*) n FROM test_attempts a WHERE ${w}`, ...p).n;
  const rows = all(`SELECT a.id, a.user_id, a.title, a.mode, a.grade, a.total, a.correct, a.wrong, a.skipped, a.percent, a.score, a.mark, a.stars, a.xp,
      a.duration_sec, a.finished_at, u.first_name, u.last_name, u.display_name, u.photo_url
    FROM test_attempts a JOIN users u ON u.id=a.user_id WHERE ${w} ORDER BY a.finished_at DESC LIMIT ? OFFSET ?`, ...p, size, (page - 1) * size);
  return { total, page, size, rows: rows.map((r) => ({ ...r, name: leaderboard.publicName(r) })) };
}, ADMIN);

route('GET', '/api/admin/attempts/:id', ({ params }) => A.result(V.id(params.id), { admin: true }), ADMIN);

// ---------------------------------------------------------------- reyting va hisobotlar
route('GET', '/api/admin/leaderboard', ({ query }) => {
  const type = ['all', 'grade', 'week'].includes(query.get('type')) ? query.get('type') : 'all';
  const g = V.grade(query.get('grade'), true);
  const rows = leaderboard.board(type === 'grade' ? 'all' : type, type === 'grade' || g ? g : null, 100);
  return { type, grade: g, rows };
}, ADMIN);

route('GET', '/api/admin/reports', ({ query }) => {
  const rep = stats.report({ by: query.get('by') || 'grade', period: query.get('period') || 'week', grade: query.get('grade') || null, from: query.get('from'), to: query.get('to') });
  return { ...rep, text: stats.reportText(rep) };
}, ADMIN);

// Frontendda chizilgan PNG hisobotni yuklab olish havolasiga aylantirish (Telegram ichida yuklash uchun)
route('POST', '/api/admin/files/png', ({ body }) => {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
  if (!m) bad("Rasm noto'g'ri");
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > 8e6) bad('Rasm juda katta');
  return { url: files.put(buf, `${String(body.name || 'hisobot').replace(/[^\w\-]/g, '_').slice(0, 60)}-${stamp()}.png`, 'image/png') };
}, { auth: 'admin', body: 12e6 });

// ---------------------------------------------------------------- kun savoli
route('GET', '/api/admin/daily', () => daily.plan(7), ADMIN);
route('PUT', '/api/admin/daily', (ctx) => {
  const r = daily.setFor(ctx.admin, ctx.body);
  L(ctx, 'daily.set', `${ctx.body.day}/${ctx.body.grade}`, { question_id: ctx.body.question_id, skipped: r.skipped });
  return { ok: true, ...r };
}, ADMIN);

// ---------------------------------------------------------------- Telegram guruh/kanal quizi
route('GET', '/api/admin/quiz', () => ({
  bot: bot.status().username,
  chats: all("SELECT * FROM telegram_groups WHERE COALESCE(bot_status,'') NOT IN ('left','kicked') ORDER BY updated_at DESC"),
  tests: quiz.quizTests(),
  running: quiz.running(),
  history: all(`SELECT id, chat_id, chat_title, channel, title, total, idx, sec, status, participants, started_at, finished_at, result_text
    FROM quiz_runs ORDER BY started_at DESC LIMIT 30`),
}), ADMIN);

// Botni qo'shgandan keyin chat ro'yxatda ko'rinmasa: @username yoki ID orqali qo'shish (bot u yerda admin bo'lishi kerak)
route('POST', '/api/admin/quiz/chats', async (ctx) => {
  const key = String(ctx.body.chat || '').trim();
  if (!/^(@[A-Za-z0-9_]{4,64}|-?\d{5,20})$/.test(key)) bad('Chat @username yoki ID (masalan, -1001234567890) ko\'rinishida bo\'lsin');
  let chat, me;
  try {
    chat = await tg('getChat', { chat_id: key });
    me = await tg('getChatMember', { chat_id: chat.id, user_id: bot.botId() });
  } catch (e) { bad(`Chat topilmadi yoki bot u yerda yo'q: ${e.description || e.message}`); }
  if (!['group', 'supergroup', 'channel'].includes(chat.type)) bad('Bu guruh yoki kanal emas');
  if (me.status !== 'administrator') bad('Bot bu chatda admin emas. Uni admin qiling (xabar yuborish huquqi bilan).');
  run(`INSERT INTO telegram_groups(chat_id, title, type, bot_status, updated_at) VALUES(?,?,?,?,?)
    ON CONFLICT(chat_id) DO UPDATE SET title=excluded.title, type=excluded.type, bot_status=excluded.bot_status, updated_at=excluded.updated_at`,
  chat.id, String(chat.title || '').slice(0, 200), chat.type, me.status, Date.now());
  L(ctx, 'quiz.chat_add', chat.id, { title: chat.title });
  return get('SELECT * FROM telegram_groups WHERE chat_id=?', chat.id);
}, ADMIN);
route('DELETE', '/api/admin/quiz/chats/:chat', (ctx) => {
  run('DELETE FROM telegram_groups WHERE chat_id=?', Number(ctx.params.chat));
  L(ctx, 'quiz.chat_remove', ctx.params.chat);
  return { ok: true };
}, ADMIN);
route('POST', '/api/admin/quiz/start', async (ctx) => {
  const r = await quiz.startFromAdmin({ chatId: Number(ctx.body.chat_id), testId: V.id(ctx.body.test_id, 'Test'),
    sec: V.int(ctx.body.sec, { min: 10, max: 600, name: 'Vaqt' }), count: ctx.body.count ? V.int(ctx.body.count, { min: 1, max: 100, name: 'Savollar soni' }) : null, by: ctx.admin.tg_id });
  L(ctx, 'quiz.start', r.chat, { test_id: r.testId, total: r.total, sec: r.sec });
  return { ok: true, id: r.id, total: r.total };
}, ADMIN);
route('POST', '/api/admin/quiz/:chat/stop', async (ctx) => {
  await quiz.stop(Number(ctx.params.chat));
  L(ctx, 'quiz.stop', ctx.params.chat);
  return { ok: true };
}, ADMIN);
// Natijalarni yuklab olish (Excel): har bir quiz — qatnashchilar, to'g'ri javoblar, vaqt
route('POST', '/api/admin/quiz/runs/:id/export', (ctx) => {
  const r = get('SELECT * FROM quiz_runs WHERE id=?', V.id(ctx.params.id));
  if (!r) notFound('Quiz topilmadi');
  const st = JSON.parse(r.state);
  const rows = [['#', 'Ism', 'Username', "To'g'ri", 'Savollar', 'Foiz', 'Vaqt (s)'],
    ...Object.values(st.scores || {}).sort((a, b) => b.ok - a.ok || a.ms - b.ms)
      .map((s, i) => [i + 1, s.name, s.username ? '@' + s.username : '', s.ok, r.idx, Math.round((100 * s.ok) / Math.max(1, r.idx)), Math.round(s.ms / 100) / 10])];
  return { url: files.put(sheets.toXlsx(rows, 'Natija'), `quiz-${r.id}-${fileBase(r.title)}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') };
}, ADMIN);

// ---------------------------------------------------------------- e'lonlar (faqat Mini App ichida)
route('GET', '/api/admin/broadcasts', () => notifications.listBroadcasts(), ADMIN);
route('POST', '/api/admin/broadcasts', (ctx) => {
  const title = V.str(ctx.body.title, { min: 2, max: 120, name: 'Sarlavha' });
  const body = V.str(ctx.body.body, { max: 1000, name: 'Matn', optional: true });
  notifications.broadcast(V.grade(ctx.body.grade, true), title, body);
  L(ctx, 'broadcast.create', null, { title, grade: ctx.body.grade || null });
  return { ok: true };
}, ADMIN);
route('DELETE', '/api/admin/broadcasts/:id', (ctx) => {
  notifications.removeBroadcast(V.id(ctx.params.id));
  L(ctx, 'broadcast.delete', ctx.params.id);
  return { ok: true };
}, ADMIN);

// ---------------------------------------------------------------- majburiy obuna (superadmin)
// Har bir kanal/guruh uchun: bot u yerda admin bo'lishi (a'zolikni faqat shunda tekshira oladi) va havola olinadi.
// Qabul qilinadi: @kanal, kanal, https://t.me/kanal, t.me/kanal yoki ID (-1001234567890).
// Yopiq kanalning taklif havolasi (t.me/+…) orqali kanalni aniqlab bo'lmaydi — ID kerak.
function chatKey(raw) {
  let key = String(raw).trim();
  if (/^(https?:\/\/)?(t\.me|telegram\.me)\/(\+|joinchat\/)/i.test(key)) bad(`«${key}» — yopiq kanalning taklif havolasi. Uning o'rniga ro'yxatdan tanlang yoki kanal ID sini (-100…) yozing.`);
  const m = /^(?:https?:\/\/)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]{4,64})\/?$/i.exec(key);
  if (m) key = '@' + m[1];
  else if (/^[A-Za-z][A-Za-z0-9_]{3,63}$/.test(key)) key = '@' + key;
  return key;
}
async function requiredChat(raw) {
  const key = chatKey(raw);
  if (!/^(@[A-Za-z0-9_]{4,64}|-?\d{5,20})$/.test(key)) bad(`«${raw}» — kanalni @username, t.me/username havolasi yoki ID (masalan, -1001234567890) ko'rinishida yozing`);
  let chat, me;
  try {
    chat = await tg('getChat', { chat_id: key });
    me = await tg('getChatMember', { chat_id: chat.id, user_id: bot.botId() });
  } catch (e) { bad(`«${key}» topilmadi yoki bot u yerda yo'q: ${e.description || e.message}`); }
  if (!['group', 'supergroup', 'channel'].includes(chat.type)) bad(`«${key}» guruh yoki kanal emas`);
  if (me.status !== 'administrator') bad(`Bot «${chat.title}» da admin emas. Uni admin qiling — aks holda obunani tekshira olmaydi.`);
  let url = chat.username ? `https://t.me/${chat.username}` : chat.invite_link;
  if (!url) { try { url = await tg('exportChatInviteLink', { chat_id: chat.id }); } catch { /* huquq yo'q */ } }
  if (!url) bad(`«${chat.title}» uchun taklif havolasini olib bo'lmadi. Botga «Foydalanuvchilarni taklif qilish» huquqini bering.`);
  return { chat_id: chat.id, title: String(chat.title || '').slice(0, 100), type: chat.type, url };
}
// Instagram: @akkaunt, akkaunt yoki profil havolasi (ilovadan ulashilgan ?igsh=… bilan ham) → https://instagram.com/akkaunt
function instagramUrl(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  const m = /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([A-Za-z0-9_.]{1,30})\/?(?:[?#].*)?$/i.exec(v) || /^@?([A-Za-z0-9_.]{1,30})$/.exec(v);
  if (!m || /^(p|reel|reels|stories|explore)$/i.test(m[1])) bad("Instagram: akkaunt nomini (@akkaunt) yoki profil havolasini (https://instagram.com/akkaunt) yozing — post yoki reels havolasi emas");
  return `https://instagram.com/${m[1]}`;
}
const label = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40);
route('PUT', '/api/admin/subscription', async (ctx) => {
  // chats: ['@kanal', …] yoki [{ key: '@kanal', label: 'Tugmadagi nom' }, …]
  const items = (Array.isArray(ctx.body.chats) ? ctx.body.chats : []).map((x) => (typeof x === 'object' && x ? { key: String(x.key || ''), label: label(x.label) } : { key: String(x), label: '' }))
    .filter((x) => x.key.trim());
  if (items.length > 10) bad("Ko'pi bilan 10 ta kanal yoki guruh");
  const chats = [];
  for (const it of items) { const c = await requiredChat(it.key); if (!chats.some((x) => x.chat_id === c.chat_id)) chats.push({ ...c, label: it.label }); }
  const ig = instagramUrl(ctx.body.instagram_url);
  const s = settings.update({ required_chats: chats, instagram_url: ig, instagram_label: label(ctx.body.instagram_label) });
  subscription.markChanged();
  L(ctx, 'subscription.update', null, { chats: chats.map((c) => c.chat_id), instagram: !!ig });
  return { required_chats: s.required_chats, instagram_url: s.instagram_url, instagram_label: s.instagram_label };
}, SUPER);

// ---------------------------------------------------------------- sozlamalar (superadmin)
route('GET', '/api/admin/settings', () => ({
  settings: settings.all(), bot: bot.status(), sub_text: bot.SUB_TEXT,
  groups: all('SELECT * FROM telegram_groups ORDER BY updated_at DESC'),
}), ADMIN);

route('PUT', '/api/admin/settings', (ctx) => {
  const b = ctx.body, patch = {};
  if ('open_access' in b) patch.open_access = V.bool(b.open_access);
  if ('maintenance' in b) patch.maintenance = V.bool(b.maintenance);
  if ('group_id' in b) patch.group_id = b.group_id === null || b.group_id === '' ? null : V.int(b.group_id, { name: 'Guruh ID' });
  if ('allow_tg_ids' in b) {
    const raw = Array.isArray(b.allow_tg_ids) ? b.allow_tg_ids : String(b.allow_tg_ids || '').split(/[\s,;]+/);
    patch.allow_tg_ids = [...new Set(raw.filter((x) => String(x).trim() !== '').map((x) => V.id(x, 'Telegram ID')))].slice(0, 500);
  }
  if ('practice_count' in b) patch.practice_count = V.int(b.practice_count, { min: 3, max: 50, name: 'Mashq savollari soni' });
  if ('practice_sec_per_q' in b) patch.practice_sec_per_q = V.int(b.practice_sec_per_q, { min: 15, max: 600, name: 'Savol vaqti' });
  if ('daily_xp' in b) patch.daily_xp = V.int(b.daily_xp, { min: 1, max: 200, name: 'Kun savoli XP' });
  if ('welcome_note' in b) patch.welcome_note = V.str(b.welcome_note, { max: 300, name: "E'lon" });
  const s = settings.update(patch);
  access.clearCache();
  L(ctx, 'settings.update', null, patch);
  return s;
}, SUPER);

// ---------------------------------------------------------------- adminlar (superadmin)
route('GET', '/api/admin/admins', () => admins.list(), ADMIN);
route('POST', '/api/admin/admins', (ctx) => {
  const a = admins.add(ctx.admin, ctx.body);
  L(ctx, 'admin.add', a.tg_id, { role: a.role });
  return a;
}, SUPER);
route('PATCH', '/api/admin/admins/:tg', (ctx) => {
  admins.setRole(ctx.admin, V.id(ctx.params.tg), ctx.body.role);
  L(ctx, 'admin.role', ctx.params.tg, { role: ctx.body.role });
  return { ok: true };
}, SUPER);
route('DELETE', '/api/admin/admins/:tg', (ctx) => {
  admins.remove(ctx.admin, V.id(ctx.params.tg));
  L(ctx, 'admin.remove', ctx.params.tg);
  return { ok: true };
}, SUPER);
route('GET', '/api/admin/audit', ({ query }) => audit.list({ limit: 200, before: query.get('before') ? Number(query.get('before')) : null }), SUPER);

// ---------------------------------------------------------------- zaxira nusxa (superadmin)
route('GET', '/api/admin/backups', () => backup.list(), SUPER);
route('POST', '/api/admin/backups', (ctx) => { const name = backup.create('manual'); L(ctx, 'backup.create', name); return { name }; }, SUPER);
route('POST', '/api/admin/backups/download', (ctx) => {
  const name = ctx.body.name ? String(ctx.body.name) : null;
  const buf = name ? backup.read(name) : backup.snapshotBuffer();
  L(ctx, 'backup.download', name || 'current');
  return { url: files.put(buf, name || `math-${stamp()}.db`, 'application/octet-stream') };
}, SUPER);
route('POST', '/api/admin/backups/restore', (ctx) => {
  const r = ctx.body.name ? backup.restoreStored(String(ctx.body.name)) : backup.restoreUpload(ctx.body.file);
  // Tiklangan bazaga ham yozamiz: kim va qachon tikladi
  audit.log(ctx.admin, 'backup.restore', ctx.body.name || 'upload', { safety: r.safety }, ctx.ip);
  admins.bootstrap();
  return { ok: true, ...r };
}, { auth: 'super', body: 60e6 });
route('DELETE', '/api/admin/backups/:name', (ctx) => { backup.remove(ctx.params.name); L(ctx, 'backup.delete', ctx.params.name); return { ok: true }; }, SUPER);

// ---------------------------------------------------------------- vaqtinchalik yuklab olish havolasi
route('GET', '/api/dl/:token/:name', ({ params, res }) => {
  const f = files.take(params.token);
  if (!f) throw new HttpError(404, 'Havola eskirgan. Qaytadan yuklab oling.');
  res.writeHead(200, { 'Content-Type': f.type, 'Content-Length': f.buf.length, 'Cache-Control': 'no-store',
    'Content-Disposition': `attachment; filename="${f.filename}"` });
  res.end(f.buf);
  return undefined;
}, { auth: 'none' });
