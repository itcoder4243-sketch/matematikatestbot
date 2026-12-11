// Savollar bazasi (admin): yaratish, tahrirlash, tasdiqlash, faolsizlantirish, o'chirish, import/eksport.
// Barcha savollar va javoblar faqat admin tomonidan kiritiladi. Savol o'quvchiga faqat tasdiqlangandan
// (active=1) keyin ko'rinadi. Har bir savol sinf, mavzu va kamida bitta testga biriktiriladi.
'use strict';
const { get, all, run, tx } = require('../database/db');
const media = require('./media');
const { now } = require('../utils/time');
const { bad, notFound, HttpError } = require('../utils/http');
const Q = require('./questions');
const sheets = require('../utils/sheets');

function checkLinks(q, testIds) {
  const topic = get('SELECT * FROM topics WHERE id=?', q.topic_id);
  if (!topic) bad('Mavzu topilmadi');
  if (topic.grade !== q.grade) bad('Mavzu boshqa sinfga tegishli');
  const ids = [...new Set((Array.isArray(testIds) ? testIds : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) bad('Savolni kamida bitta testga biriktiring');
  for (const id of ids) {
    const t = get('SELECT grade FROM tests WHERE id=?', id);
    if (!t) bad(`Test topilmadi (#${id})`);
    if (t.grade !== q.grade) bad('Tanlangan test boshqa sinf uchun');
  }
  return ids;
}

function attach(questionId, testIds) {
  const cur = new Set(all('SELECT test_id FROM test_questions WHERE question_id=?', questionId).map((r) => r.test_id));
  for (const t of cur) if (!testIds.includes(t)) run('DELETE FROM test_questions WHERE test_id=? AND question_id=?', t, questionId);
  for (const t of testIds) {
    if (cur.has(t)) continue;
    const pos = get('SELECT COALESCE(MAX(pos),0)+1 p FROM test_questions WHERE test_id=?', t).p;
    run('INSERT INTO test_questions(test_id, question_id, pos) VALUES(?,?,?)', t, questionId, pos);
  }
}

function insert(actor, input) {
  const q = Q.normalize(input);
  q.image = media.store(q.image);
  const testIds = checkLinks(q, input.test_ids);
  const t = now();
  const r = run(`INSERT INTO questions(grade, topic_id, kind, text, image, data, answer, explanation, steps, difficulty, active, created_by, approved_by, approved_at, created_at, updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, q.grade, q.topic_id, q.kind, q.text, q.image, q.data, q.answer, q.explanation, q.steps, q.difficulty,
  q.active, actor.tg_id, q.active ? actor.tg_id : null, q.active ? t : null, t, t);
  const id = Number(r.lastInsertRowid);
  attach(id, testIds);
  return id;
}

const create = (actor, input) => tx(() => getOne(insert(actor, input)));

function update(actor, id, input) {
  return tx(() => {
    const old = get('SELECT * FROM questions WHERE id=?', id);
    if (!old) notFound('Savol topilmadi');
    const q = Q.normalize(input);
    q.image = media.store(q.image);
    const testIds = checkLinks(q, input.test_ids);
    const approve = q.active && !old.active;
    run(`UPDATE questions SET grade=?, topic_id=?, kind=?, text=?, image=?, data=?, answer=?, explanation=?, steps=?, difficulty=?, active=?,
      approved_by=CASE WHEN ? THEN ? ELSE approved_by END, approved_at=CASE WHEN ? THEN ? ELSE approved_at END, updated_at=? WHERE id=?`,
    q.grade, q.topic_id, q.kind, q.text, q.image, q.data, q.answer, q.explanation, q.steps, q.difficulty, q.active,
    approve ? 1 : 0, actor.tg_id, approve ? 1 : 0, now(), now(), id);
    attach(id, testIds);
    return getOne(id);
  });
}

// Bir nechta savolni tasdiqlash (active=1) yoki faolsizlantirish (active=0)
function setActive(actor, ids, active) {
  const list = [...new Set((ids || []).map(Number).filter(Number.isInteger))].slice(0, 1000);
  if (!list.length) bad('Savol tanlanmagan');
  return tx(() => {
    let n = 0;
    for (const id of list) {
      const q = get('SELECT active FROM questions WHERE id=?', id);
      if (!q || !!q.active === !!active) continue;
      if (active) run('UPDATE questions SET active=1, approved_by=?, approved_at=?, updated_at=? WHERE id=?', actor.tg_id, now(), now(), id);
      else run('UPDATE questions SET active=0, updated_at=? WHERE id=?', now(), id);
      n++;
    }
    return n;
  });
}

function remove(id) {
  const q = get('SELECT id FROM questions WHERE id=?', id);
  if (!q) notFound('Savol topilmadi');
  // Eski natijalar tahlili saqlanib qoladi: urinishlarda savol nusxasi (snapshot) bor
  run('DELETE FROM questions WHERE id=?', id);
}

function getOne(id) {
  const row = get('SELECT * FROM questions WHERE id=?', id);
  if (!row) notFound('Savol topilmadi');
  const e = Q.toEditor(row);
  e.test_ids = all('SELECT test_id FROM test_questions WHERE question_id=?', id).map((r) => r.test_id);
  e.approved_at = row.approved_at; e.approved_by = row.approved_by; e.created_by = row.created_by;
  const st = get(`SELECT COUNT(*) n, COALESCE(SUM(is_correct),0) c FROM attempt_answers aa JOIN test_attempts ta ON ta.id=aa.attempt_id
    WHERE aa.question_id=? AND ta.finished_at IS NOT NULL`, id);
  e.stats = { answered: st.n, correct: st.c };
  // O'quvchi qanday ko'rishini oldindan ko'rish (aralashtirilmagan)
  e.preview = Q.buildView(row, { shuffle: false }).client;
  return e;
}

function list({ grade, topic_id, test_id, kind, status, q, page = 1, size = 30 }) {
  const w = ['1=1'], p = [];
  if (grade) { w.push('q.grade=?'); p.push(Number(grade)); }
  if (topic_id) { w.push('q.topic_id=?'); p.push(Number(topic_id)); }
  if (test_id) { w.push('q.id IN (SELECT question_id FROM test_questions WHERE test_id=?)'); p.push(Number(test_id)); }
  if (kind && Q.KINDS[kind]) { w.push('q.kind=?'); p.push(kind); }
  if (status === 'active') w.push('q.active=1');
  if (status === 'draft') w.push('q.active=0');
  if (q) { w.push('(q.text LIKE ? OR q.id=?)'); p.push(`%${String(q).slice(0, 100)}%`, Number(q) || -1); }
  const where = w.join(' AND ');
  const total = get(`SELECT COUNT(*) n FROM questions q WHERE ${where}`, ...p).n;
  size = Math.min(100, Math.max(5, Number(size) || 30));
  page = Math.max(1, Number(page) || 1);
  const rows = all(`SELECT q.id, q.grade, q.topic_id, t.title topic_title, q.kind, q.text, q.difficulty, q.active, q.image IS NOT NULL has_image, q.updated_at,
      (SELECT GROUP_CONCAT(ts.title, '; ') FROM test_questions tq JOIN tests ts ON ts.id=tq.test_id WHERE tq.question_id=q.id) tests
    FROM questions q LEFT JOIN topics t ON t.id=q.topic_id WHERE ${where} ORDER BY q.id DESC LIMIT ? OFFSET ?`, ...p, size, (page - 1) * size);
  return { total, page, size, rows };
}

// ---------------------------------------------------------------- import
function decodeFile(body) {
  const name = String(body.name || '').toLowerCase();
  const m = /^data:[^;]*;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.file || ''));
  if (!m) bad('Fayl yuborilmadi');
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > 8e6) bad('Fayl juda katta (8 MB gacha)');
  let rows;
  try {
    rows = name.endsWith('.xlsx') || buf.readUInt32LE(0) === 0x04034b50 ? sheets.parseXlsx(buf) : sheets.parseCsv(buf.toString('utf8'));
  } catch (e) { bad(`Faylni o'qib bo'lmadi: ${e.message}`); }
  if (rows.length < 2) bad("Faylda sarlavha va kamida bitta savol qatori bo'lishi kerak");
  const header = rows[0].map((h) => String(h).trim().toLowerCase().replace(/[‘’ʻʼ']/g, '').replace(/\s+/g, '_'));
  const norm = (h) => ({ "qo'shimcha": 'qoshimcha', qoshimcha: 'qoshimcha', a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F' }[h] || h);
  const cols = header.map(norm);
  for (const need of ['sinf', 'mavzu', 'test', 'tur', 'javob']) if (!cols.includes(need)) bad(`Sarlavhada "${need}" ustuni yo'q. Shablonni yuklab oling.`);
  if (rows.length > 2001) bad("Bir martada ko'pi bilan 2000 ta savol import qilinadi");
  return rows.slice(1).map((r, i) => ({ line: i + 2, rec: Object.fromEntries(cols.map((c, j) => [c, String(r[j] ?? '').trim()])) }));
}

const lookup = {
  topic: (grade, key) => (/^\d+$/.test(key) ? get('SELECT * FROM topics WHERE id=? AND grade=?', Number(key), grade)
    : get('SELECT * FROM topics WHERE grade=? AND lower(title)=lower(?)', grade, key)),
  test: (grade, key) => (/^\d+$/.test(key) ? get('SELECT * FROM tests WHERE id=? AND grade=?', Number(key), grade)
    : get('SELECT * FROM tests WHERE grade=? AND lower(title)=lower(?)', grade, key)),
};

// Har bir qatorni tekshiradi: xatolar ro'yxati va o'tadigan savollar
function validateRows(items) {
  return items.map(({ line, rec }) => {
    try {
      const input = Q.fromSheetRow(rec, lookup);
      const q = Q.normalize({ ...input, active: false });
      checkLinks(q, input.test_ids);
      return { line, ok: true, input, summary: { grade: q.grade, kind: q.kind, text: q.text.slice(0, 120) } };
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      return { line, ok: false, error: e.message, summary: { text: String(rec.savol || '').slice(0, 120) } };
    }
  });
}

function importPreview(body) {
  const checked = validateRows(decodeFile(body));
  return { total: checked.length, valid: checked.filter((c) => c.ok).length, invalid: checked.filter((c) => !c.ok).length,
    rows: checked.map(({ line, ok, error, summary }) => ({ line, ok, error, ...summary })) };
}

// Import qilingan savollar QORALAMA holatida saqlanadi — admin ko'rib chiqib tasdiqlaydi
function importCommit(actor, body) {
  const checked = validateRows(decodeFile(body));
  const bad_ = checked.filter((c) => !c.ok);
  if (bad_.length && !body.skip_invalid) bad(`${bad_.length} ta qatorda xato bor. Avval tuzating yoki "xatolilarni o'tkazib yuborish"ni tanlang.`);
  return tx(() => {
    const ids = checked.filter((c) => c.ok).map((c) => insert(actor, { ...c.input, active: false }));
    return { imported: ids.length, skipped: bad_.length, ids };
  });
}

function exportRows(filter) {
  const rows = all(`SELECT q.*, t.title topic_title FROM questions q LEFT JOIN topics t ON t.id=q.topic_id
    WHERE (? IS NULL OR q.grade=?) AND (? IS NULL OR q.topic_id=?) ORDER BY q.grade, q.topic_id, q.id`,
  filter.grade || null, filter.grade || null, filter.topic_id || null, filter.topic_id || null);
  const testsOf = (id) => all('SELECT ts.title FROM test_questions tq JOIN tests ts ON ts.id=tq.test_id WHERE tq.question_id=?', id).map((r) => r.title);
  return [Q.SHEET_HEADER, ...rows.map((r) => Q.toSheetRow(r, r.topic_title, testsOf(r.id)))];
}

// Shablon: faqat ustunlar sarlavhasi (namuna savollar yo'q — savollarni admin o'zi yozadi).
// Ustunlar izohi admin panelda va README da.
const templateRows = () => [Q.SHEET_HEADER];

module.exports = { insertQuestion: insert, create, update, setActive, remove, getOne, list, importPreview, importCommit, exportRows, templateRows };
