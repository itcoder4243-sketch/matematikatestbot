// Bitta test = bitta fayl (Excel yoki CSV). Admin faylni tayyorlab yuklaydi — test va savollar birdaniga
// platformaga chiqadi; xuddi shu ko'rinishda testni yuklab olish (eksport) ham mumkin, uni qayta yuklasa bo'ladi.
//
// Fayl tuzilishi:
//   1) yuqorida test sozlamalari — har qatorda "kalit | qiymat":  test_nomi, sinf, vaqt_daqiqa, ochiq_sinflar,
//      holat (faol | qoralama), aralashtirish (ha | yo'q), mavzu, tavsif
//   2) keyin savollar jadvali: sarlavha qatori (mavzu, tur, savol, A–F, javob, qoshimcha, murakkablik, izoh, yechim, rasm)
//      va har qatorda bitta savol — savollar bazasi importidagi ustunlar bilan bir xil.
// Savollarni admin yozadi; tizim javob hisoblamaydi. Faylni yuklagan admin ularni tasdiqlagan hisoblanadi
// (yuklashda «darhol tasdiqlash» belgisi olib tashlansa — qoralama bo'lib tushadi).
'use strict';
const { get, all, run, tx } = require('../database/db');
const { now } = require('../utils/time');
const { bad, HttpError } = require('../utils/http');
const sheets = require('../utils/sheets');
const Q = require('./questions');
const bank = require('./questionbank');

const Q_HEADER = ['mavzu', 'tur', 'savol', 'A', 'B', 'C', 'D', 'E', 'F', 'javob', 'qoshimcha', 'murakkablik', 'izoh', 'yechim', 'rasm'];
const KEYS = { test_nomi: 'title', test: 'title', nomi: 'title', sinf: 'grade', vaqt_daqiqa: 'minutes', vaqt: 'minutes',
  ochiq_sinflar: 'open', tavsif: 'description', mavzu: 'topic', holat: 'status', aralashtirish: 'shuffle', savollar_soni: 'count' };
const normKey = (h) => String(h ?? '').trim().toLowerCase().replace(/[‘’ʻʼ'`]/g, '').replace(/\s+/g, '_');
const normCol = (h) => ({ "qo'shimcha": 'qoshimcha', a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F' }[h] || h);
const yes = (v) => /^(ha|xa|yes|1|true|faol|ochiq)$/i.test(String(v ?? '').trim());
const TEST_PH = 2e9; // tekshiruv paytida test hali yaratilmagan — vaqtinchalik ID
const TOPIC_PH = 1e9;

function readRows(body) {
  const name = String(body.name || '').toLowerCase();
  const m = /^data:[^;]*;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.file || ''));
  if (!m) bad('Fayl yuborilmadi');
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > 8e6) bad('Fayl juda katta (8 MB gacha)');
  try {
    return name.endsWith('.xlsx') || buf.readUInt32LE(0) === 0x04034b50 ? sheets.parseXlsx(buf, true) : sheets.parseCsv(buf.toString('utf8'), true);
  } catch (e) { bad(`Faylni o'qib bo'lmadi: ${e.message}`); }
}

// Fayl → { settings, questions: [{line, rec}] }
function parse(body) {
  const rows = readRows(body);
  const hi = rows.findIndex((r) => { const c = r.map(normKey); return c.includes('tur') && c.includes('savol'); });
  if (hi < 0) bad("Savollar jadvali topilmadi: «tur» va «savol» ustunlari bor sarlavha qatori kerak. Shablonni yuklab oling.");
  const raw = {};
  for (const r of rows.slice(0, hi)) {
    const k = KEYS[normKey(r[0])];
    if (k && String(r[1] ?? '').trim() !== '') raw[k] = String(r[1]).trim();
  }
  if (!raw.title) bad('Test nomi (test_nomi) yozilmagan');
  const grade = Number(raw.grade);
  if (![1, 2, 3, 4].includes(grade)) bad('Sinf (sinf) 1–4 bo\'lishi kerak');
  const minutes = raw.minutes ? Number(String(raw.minutes).replace(',', '.')) : 40;
  if (!(minutes >= 1 && minutes <= 240)) bad('Vaqt (vaqt_daqiqa) 1–240 daqiqa bo\'lishi kerak');
  const open = new Set([grade]);
  for (const g of String(raw.open || '').split(/[,; ]+/).filter(Boolean)) {
    if (/^(hamma|barcha)/i.test(g)) [1, 2, 3, 4].forEach((x) => open.add(x));
    else if ([1, 2, 3, 4].includes(Number(g))) open.add(Number(g));
    else bad(`Ochiq sinflar noto'g'ri: «${g}» (masalan: 1,2,3,4 yoki hamma)`);
  }
  const settings = {
    title: raw.title.slice(0, 150), grade, minutes, description: raw.description ? raw.description.slice(0, 1000) : null,
    open_grades: open.size > 1 ? [...open].sort().join(',') : null, topic: raw.topic || '',
    status: raw.status && /^(qoralama|draft|yopiq|yo'?q)$/i.test(raw.status) ? 'draft' : 'active',
    shuffle: raw.shuffle === undefined ? 1 : (yes(raw.shuffle) ? 1 : 0), count: raw.count ? Number(raw.count) : null,
  };
  const cols = rows[hi].map(normKey).map(normCol);
  const questions = rows.slice(hi + 1).map((r, i) => ({ line: hi + i + 2, rec: Object.fromEntries(cols.map((c, j) => [c, String(r[j] ?? '').trim()])) }))
    .filter((x) => x.rec.savol || x.rec.qoshimcha || x.rec.javob);
  if (!questions.length) bad("Faylda birorta ham savol yo'q");
  if (questions.length > 100) bad("Bitta testda ko'pi bilan 100 ta savol bo'ladi");
  return { settings, questions };
}

function check(body) {
  const { settings: s, questions } = parse(body);
  const newTopics = [];
  const lookup = {
    topic: (grade, key) => {
      const t = /^\d+$/.test(key) ? get('SELECT id FROM topics WHERE id=? AND grade=?', Number(key), grade)
        : get('SELECT id FROM topics WHERE grade=? AND lower(title)=lower(?)', grade, key);
      if (t) return t;
      if (/^\d+$/.test(key)) return null;
      let i = newTopics.findIndex((x) => x.toLowerCase() === key.toLowerCase());
      if (i < 0) i = newTopics.push(key.slice(0, 120)) - 1;
      return { id: TOPIC_PH + i };
    },
    test: () => ({ id: TEST_PH }),
  };
  const rows = questions.map(({ line, rec }) => {
    try {
      const input = Q.fromSheetRow({ ...rec, sinf: s.grade, test: s.title, mavzu: rec.mavzu || s.topic }, lookup);
      const q = Q.normalize({ ...input, active: false });
      return { line, ok: true, input, summary: { kind: q.kind, text: q.text.slice(0, 120) } };
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      return { line, ok: false, error: e.message, summary: { text: String(rec.savol || '').slice(0, 120) } };
    }
  });
  const existing = get('SELECT id, title, status FROM tests WHERE grade=? AND lower(title)=lower(?)', s.grade, s.title);
  return { settings: s, rows, newTopics, existing };
}

function preview(body) {
  const c = check(body);
  return { settings: c.settings, existing: c.existing || null, new_topics: c.newTopics,
    total: c.rows.length, valid: c.rows.filter((r) => r.ok).length, invalid: c.rows.filter((r) => !r.ok).length,
    rows: c.rows.map(({ line, ok, error, summary }) => ({ line, ok, error, ...summary })) };
}

// replace: shu nomli test bo'lsa, uning eski savollari ajratiladi (boshqa testda yo'q bo'lganlari qoralamaga o'tadi)
function commit(actor, body) {
  const c = check(body);
  const s = c.settings;
  const badRows = c.rows.filter((r) => !r.ok);
  if (badRows.length) bad(`${badRows.length} ta qatorda xato bor (birinchisi ${badRows[0].line}-qator: ${badRows[0].error}). Faylni tuzatib qayta yuklang.`);
  if (c.existing && !body.replace) bad(`«${c.existing.title}» nomli test allaqachon bor. Uni shu fayl bilan almashtirish uchun «Mavjud testni almashtirish» belgisini qo'ying.`);
  const approve = body.approve !== false;
  return tx(() => {
    const t = now();
    const topicIds = c.newTopics.map((title) => Number(run('INSERT INTO topics(subject_id, grade, title, sort, active, created_at) VALUES(1,?,?,99,1,?)', s.grade, title, t).lastInsertRowid));
    const count = Math.min(100, s.count || c.rows.length);
    let id = c.existing?.id;
    if (id) {
      const orphans = all(`SELECT question_id FROM test_questions WHERE test_id=? AND question_id NOT IN
        (SELECT question_id FROM test_questions WHERE test_id<>?)`, id, id).map((r) => r.question_id);
      run('DELETE FROM test_questions WHERE test_id=?', id);
      for (const q of orphans) run('UPDATE questions SET active=0, updated_at=? WHERE id=?', t, q);
      run(`UPDATE tests SET description=?, question_count=?, time_limit_sec=?, status='draft', shuffle=?, open_grades=?, updated_at=? WHERE id=?`,
        s.description, count, Math.round(s.minutes * 60), s.shuffle, s.open_grades, t, id);
    } else {
      id = Number(run(`INSERT INTO tests(title, description, grade, question_count, time_limit_sec, status, shuffle, open_grades, created_by, created_at, updated_at)
        VALUES(?,?,?,?,?,'draft',?,?,?,?,?)`, s.title, s.description, s.grade, count, Math.round(s.minutes * 60), s.shuffle, s.open_grades, actor.tg_id, t, t).lastInsertRowid);
    }
    const ids = c.rows.map(({ input }) => bank.insertQuestion(actor, {
      ...input, active: approve, test_ids: [id], topic_id: input.topic_id >= TOPIC_PH ? topicIds[input.topic_id - TOPIC_PH] : input.topic_id,
    }));
    const status = s.status === 'active' && approve ? 'active' : 'draft';
    run('UPDATE tests SET status=? WHERE id=?', status, id);
    return { test_id: id, title: s.title, imported: ids.length, replaced: !!c.existing, status, new_topics: c.newTopics };
  });
}

// ---------------------------------------------------------------- eksport va shablon
const yn = (b) => (b ? 'ha' : "yo'q");
function settingsRows(t) {
  return [
    ['test_nomi', t.title], ['sinf', t.grade], ['vaqt_daqiqa', Math.round(t.time_limit_sec / 60)], ['ochiq_sinflar', t.open_grades || String(t.grade)],
    ['holat', t.status === 'active' ? 'faol' : 'qoralama'], ['aralashtirish', yn(t.shuffle)], ['tavsif', t.description || ''],
  ];
}

function exportRows(testId) {
  const t = get('SELECT * FROM tests WHERE id=?', testId);
  if (!t) return null;
  const qs = all(`SELECT q.*, tp.title topic_title FROM test_questions tq JOIN questions q ON q.id=tq.question_id
    LEFT JOIN topics tp ON tp.id=q.topic_id WHERE tq.test_id=? ORDER BY tq.pos, q.id`, testId);
  const pick = (row) => { const full = Q.toSheetRow(row, row.topic_title); return Q_HEADER.map((h) => full[Q.SHEET_HEADER.indexOf(h)] ?? ''); };
  return { test: t, rows: [...settingsRows(t), [], Q_HEADER, ...qs.map(pick)] };
}

// Shablon: sozlamalar namunasi + har bir savol turidan bitta NAMUNA (yuklashdan oldin o'chirib, o'z savollaringizni yozasiz)
function templateRows() {
  const sample = [
    ['Mantiqiy fikrlash', 'mcq', 'NAMUNA. 3 ta olma va 4 ta nok bor. Jami nechta meva?', '6', '7', '8', '9', '', '', 'B', '', 1, 'Hammasini qo\'shib chiq!', '3 + 4 = 7', ''],
    ["Ko'paytirish va bo'lish", 'number', "NAMUNA. 6 ta qutida 8 tadan qalam bor. Jami nechta qalam?", '', '', '', '', '', '', '48', 'ta', 1, '', '6 · 8 = 48', ''],
    ["Ko'paytirish va bo'lish", 'expression', 'NAMUNA. Ifodaning qiymatini toping', '', '', '', '', '', '', '211', '148 + 7 × 9', 2, 'Avval × va :, keyin + va −', '7 × 9 = 63 | 148 + 63 = 211', ''],
    ['Mantiqiy fikrlash', 'sequence', "NAMUNA. Qonuniyatni toping va kataklarni to'ldiring", '', '', '', '', '', '', '32; 64', '2; 4; 8; 16; ?; ?', 2, '', 'Har bir son 2 marta ortadi', ''],
    ["O'lchov birliklari", 'sequence', 'NAMUNA. 230 daqiqa necha soat necha daqiqa?', '', '', '', '', '', '', '3; 50', '?; soat; ?; daqiqa', 1, '1 soat = 60 daqiqa', '3 soat = 180 daqiqa | 230 − 180 = 50', ''],
    ["Ko'p xonali sonlar", 'compare', 'NAMUNA. Taqqoslang', '', '', '', '', '', '', '>', '5 km | 4 800 m', 1, '', '5 km = 5 000 m > 4 800 m', ''],
    ["O'lchov birliklari", 'match', 'NAMUNA. Moslang', '1 m=100 sm', '1 dm=10 sm', '1 sm=10 mm', '', '', '', '', '', 1, '', '', ''],
  ];
  const head = [
    ['test_nomi', '5-test: 10–11-darslar', '← test nomi (shu nomli test bo\'lsa, yuklashda almashtirish so\'raladi)'],
    ['sinf', 3, '← testning asosiy sinfi: 1, 2, 3 yoki 4'],
    ['vaqt_daqiqa', 40, '← butun test uchun vaqt (daqiqa)'],
    ['ochiq_sinflar', '1,2,3,4', '← qaysi sinflarga ochiq (hamma — barcha sinflar)'],
    ['holat', 'faol', "← faol — o'quvchilar platformada ko'radi; qoralama — yashirin (masalan, faqat guruhdagi quiz uchun)"],
    ['aralashtirish', 'ha', '← savollar tartibi har o\'quvchida aralashsinmi (ha / yo\'q)'],
    ['mavzu', 'Mantiqiy fikrlash', "← savol qatorida mavzu yozilmasa — shu mavzu olinadi"],
    ['tavsif', 'Darslik bo\'yicha qiziqarli topshiriqlar', '← o\'quvchiga ko\'rinadigan qisqa izoh'],
    [],
  ];
  const guide = [
    ['Ustun', 'Nima yoziladi'],
    ['mavzu', "Mavzu nomi (shu sinfdagi mavjud mavzu). Yangi nom yozilsa — yangi mavzu yaratiladi. Bo'sh — yuqoridagi «mavzu»"],
    ['tur', 'mcq — variantli (A–F) · number — sonli javob · expression — ifoda · sequence — kataklar · compare — taqqoslash (<, >, =) · match — moslashtirish'],
    ['savol', 'Savol matni. Kasr: $\\frac{1}{4}$ yoki 1/4'],
    ['A … F', 'mcq: variantlar (kamida 2 ta). match: juftliklar «chap=o\'ng» ko\'rinishida (2–6 ta)'],
    ['javob', "mcq: to'g'ri variant harfi (A, B, …) · number/expression: javob (bir nechta to'g'ri javob bo'lsa «;» bilan) · sequence: bo'sh kataklar javoblari «;» bilan · compare: <, > yoki ="],
    ['qoshimcha', "number: o'lchov birligi (sm, ta, kg) · expression: ifoda (148 + 7 × 9) · sequence: kataklar «;» bilan, bo'sh katak — ? · compare: «chap | o'ng»"],
    ['murakkablik', '1 — oson, 2 — o\'rta, 3 — qiyin (IQ)'],
    ['izoh', "Yordamchi maslahat (yechishdan oldin ko'rinadi)"],
    ['yechim', 'Yechim qadamlari «|» bilan ajratiladi — natijada ko\'rsatiladi'],
    ['rasm', "Rasm havolasi (https://...). Bo'sh qolishi mumkin"],
    [],
    ['Eslatma', "NAMUNA qatorlarini o'chirib, o'z savollaringizni yozing. Bitta fayl — bitta test (ko'pi bilan 100 savol). Telegram guruh quizida «mcq» savollar o'z variantlari bilan, boshqalari esa avtomatik variantlar bilan chiqadi (match turidan tashqari)."],
  ];
  return { rows: [...head, Q_HEADER, ...sample], guide };
}

module.exports = { parse, preview, commit, exportRows, templateRows, Q_HEADER };
