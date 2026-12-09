// Savollar: turlar, validatsiya, test uchun ko'rinish (aralashtirish), javobni tekshirish, tahlil.
//
// Turlar va saqlanish shakli (data / answer):
//   mcq        — data {options:[...]}               answer {index}
//   number     — data {unit?}                       answer {values:[...]}    (bir nechta to'g'ri yozilish)
//   expression — data {expr, unit?}                 answer {values:[...]}    (bo'sh bo'lsa ifodadan hisoblanadi)
//   sequence   — data {items:["2","4",null,"8"]}    answer {values:[...]}    (har bir bo'sh joy uchun)
//   match      — data {left:[...], right:[...]}     answer {}                (right[i] ↔ left[i])
//   compare    — data {left, right}                 answer {sign}            ('<' | '>' | '=')
// Rasmli, geometrik va mantiqiy savollar — shu turlarning istalgani + rasm (image) yoki mavzu toifasi.
'use strict';
const crypto = require('node:crypto');
const { bad } = require('../utils/http');
const { numericMatch, valueOf } = require('../utils/mathcheck');

const KINDS = {
  mcq: 'Variantli (bitta to\'g\'ri javob)',
  number: 'Sonli javob',
  expression: 'Ifodani hisoblash',
  sequence: 'Ketma-ketlikni davom ettirish',
  match: 'Moslashtirish',
  compare: 'Taqqoslash (<, >, =)',
};
const LETTERS = 'ABCDEF';
const SIGNS = ['<', '=', '>'];

const str = (v, max, name) => {
  const s = String(v ?? '').trim();
  if (s.length > max) bad(`${name} juda uzun (ko'pi bilan ${max} belgi)`);
  return s;
};
const list = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/\s*;\s*|\n/)).map((x) => String(x ?? '').trim()).filter((x) => x !== '');

function cleanImage(v) {
  const s = String(v ?? '').trim();
  if (!s) return null;
  if (/^https:\/\/[^\s"'<>]{1,1000}$/.test(s)) return s;
  if (/^\/media\/[0-9a-f]{32}\.(png|jpg|gif|webp|svg)$/.test(s)) return s; // avval yuklangan rasm
  // SVG ham ruxsat: <img> ichida SVG skriptlari bajarilmaydi
  if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length < 3e6) return s;
  bad("Rasm formati noto'g'ri (PNG/JPG/WebP/GIF/SVG, 2 MB gacha yoki https havola)");
}

function cleanSteps(v) {
  const arr = Array.isArray(v) ? v : String(v ?? '').split('\n');
  const steps = arr.map((x) => String(x ?? '').trim()).filter(Boolean).slice(0, 12);
  for (const s of steps) if (s.length > 500) bad('Yechim bosqichi juda uzun');
  return steps;
}

// Admin yuborgan (yoki importdagi) savolni tekshirib, bazaga yoziladigan ko'rinishga keltiradi
function normalize(input) {
  const kind = String(input.kind || '');
  if (!KINDS[kind]) bad("Savol turi noto'g'ri");
  const grade = Number(input.grade);
  if (![1, 2, 3, 4].includes(grade)) bad('Sinf 1–4 oralig\'ida bo\'lishi kerak');
  const difficulty = Number(input.difficulty || 1);
  if (![1, 2, 3].includes(difficulty)) bad('Murakkablik 1, 2 yoki 3 bo\'lishi kerak');
  const text = str(input.text, 2000, 'Savol matni');
  if (!text && kind !== 'expression' && kind !== 'compare') bad('Savol matni bo\'sh');
  const unit = str(input.unit ?? input.data?.unit, 20, 'O\'lchov birligi');
  let data = {}, answer = {};

  if (kind === 'mcq') {
    const options = (input.options ?? input.data?.options ?? []).map((o) => str(o, 300, 'Variant')).filter((o) => o !== '');
    if (options.length < 2 || options.length > 6) bad('Variantlar soni 2 tadan 6 tagacha bo\'lishi kerak');
    if (new Set(options).size !== options.length) bad('Variantlar takrorlanmasligi kerak');
    let idx = input.correct ?? input.answer?.index;
    if (typeof idx === 'string' && /^[A-Fa-f]$/.test(idx.trim())) idx = LETTERS.indexOf(idx.trim().toUpperCase());
    idx = Number(idx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) bad('To\'g\'ri variant belgilanmagan');
    data = { options }; answer = { index: idx };
  } else if (kind === 'number' || kind === 'expression') {
    const expr = kind === 'expression' ? str(input.expr ?? input.data?.expr, 200, 'Ifoda') : '';
    if (kind === 'expression' && !expr) bad('Ifoda kiritilmagan');
    // To'g'ri javobni faqat admin kiritadi — server o'zi hisoblab qo'ymaydi
    const values = list(input.answers ?? input.answer?.values);
    if (!values.length) bad('To\'g\'ri javob kiritilmagan');
    for (const v of values) if (v.length > 40) bad('Javob juda uzun');
    data = kind === 'expression' ? { expr } : {};
    if (unit) data.unit = unit;
    answer = { values };
  } else if (kind === 'sequence') {
    let items = input.items ?? input.data?.items;
    if (!Array.isArray(items)) {
      const s = String(items ?? '');
      items = s.split(s.includes(';') ? ';' : ','); // o'nli kasrli ketma-ketlikda ";" ishlatiladi
    }
    items = items.map((x) => {
      const s = x == null ? '' : String(x).trim();
      return s === '' || s === '?' || s === '_' ? null : s.slice(0, 30);
    });
    const blanks = items.filter((x) => x === null).length;
    if (items.length < 3 || items.length > 15) bad('Ketma-ketlikda 3 tadan 15 tagacha element bo\'lishi kerak');
    if (!blanks || blanks > 4) bad('Ketma-ketlikda 1–4 ta bo\'sh joy (?) bo\'lishi kerak');
    const values = list(input.answers ?? input.answer?.values);
    if (values.length !== blanks) bad(`Bo'sh joylar soni (${blanks}) va javoblar soni (${values.length}) teng emas`);
    data = { items }; answer = { values };
  } else if (kind === 'match') {
    let pairs = input.pairs;
    if (!pairs && input.data?.left) pairs = input.data.left.map((l, i) => ({ left: l, right: input.data.right[i] }));
    pairs = (pairs || []).map((p) => ({ left: str(p.left, 150, 'Juftlik'), right: str(p.right, 150, 'Juftlik') })).filter((p) => p.left || p.right);
    if (pairs.length < 2 || pairs.length > 6) bad('Moslashtirishda 2 tadan 6 tagacha juftlik bo\'lishi kerak');
    if (pairs.some((p) => !p.left || !p.right)) bad('Har bir juftlikning ikkala tomoni to\'ldirilishi kerak');
    if (new Set(pairs.map((p) => p.right)).size !== pairs.length) bad('O\'ng ustundagi qiymatlar takrorlanmasligi kerak');
    data = { left: pairs.map((p) => p.left), right: pairs.map((p) => p.right) };
  } else if (kind === 'compare') {
    const left = str(input.left ?? input.data?.left, 100, 'Chap tomon');
    const right = str(input.right ?? input.data?.right, 100, 'O\'ng tomon');
    if (!left || !right) bad('Taqqoslanadigan ikkala tomon kiritilishi kerak');
    const sign = String(input.sign ?? input.answer?.sign ?? '').trim();
    if (!SIGNS.includes(sign)) bad('To\'g\'ri belgi (<, >, =) tanlanmagan');
    data = { left, right }; answer = { sign };
  }

  const topicId = Number(input.topic_id);
  if (!Number.isInteger(topicId) || topicId <= 0) bad('Mavzu tanlanmagan');
  return {
    grade, topic_id: topicId, kind, text, difficulty,
    image: cleanImage(input.image),
    data: JSON.stringify(data), answer: JSON.stringify(answer),
    explanation: str(input.explanation, 3000, 'Izoh') || null,
    steps: JSON.stringify(cleanSteps(input.steps)),
    active: input.active ? 1 : 0,
  };
}

const parse = (q) => ({
  ...q,
  data: typeof q.data === 'string' ? JSON.parse(q.data || '{}') : q.data || {},
  answer: typeof q.answer === 'string' ? JSON.parse(q.answer || '{}') : q.answer || {},
  steps: typeof q.steps === 'string' ? JSON.parse(q.steps || '[]') : q.steps || [],
});

// Admin tahrirlash formasi uchun tekis ko'rinish
function toEditor(row) {
  const q = parse(row);
  const out = { id: q.id, grade: q.grade, topic_id: q.topic_id, kind: q.kind, text: q.text, image: q.image, difficulty: q.difficulty,
    explanation: q.explanation || '', steps: q.steps, active: !!q.active, unit: q.data.unit || '' };
  if (q.kind === 'mcq') Object.assign(out, { options: q.data.options, correct: q.answer.index });
  if (q.kind === 'number' || q.kind === 'expression') Object.assign(out, { answers: q.answer.values, expr: q.data.expr || '' });
  if (q.kind === 'sequence') Object.assign(out, { items: q.data.items.map((x) => (x === null ? '?' : x)), answers: q.answer.values });
  if (q.kind === 'match') out.pairs = q.data.left.map((l, i) => ({ left: l, right: q.data.right[i] }));
  if (q.kind === 'compare') Object.assign(out, { left: q.data.left, right: q.data.right, sign: q.answer.sign });
  return out;
}

function shuffled(n, doShuffle = true) {
  const a = [...Array(n).keys()];
  if (!doShuffle) return a;
  for (let i = n - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// O'quvchiga ko'rsatiladigan ko'rinish (to'g'ri javobsiz) va serverda qoladigan kalit
function buildView(row, { shuffle = true } = {}) {
  const q = parse(row);
  const client = { kind: q.kind, text: q.text, image: q.image || null, difficulty: q.difficulty };
  const key = {};
  if (q.kind === 'mcq') {
    // "Hammasi to'g'ri" kabi variantlar oxirida qolishi uchun ular aralashtirilmaydi
    const fixed = q.data.options.map((o) => /hammasi|barchasi|hech biri|to'g'ri javob yo'q/i.test(o));
    const order = shuffled(q.data.options.length, shuffle && !fixed.some(Boolean));
    key.order = order;
    client.options = order.map((i) => q.data.options[i]);
  } else if (q.kind === 'number' || q.kind === 'expression') {
    if (q.data.expr) client.expr = q.data.expr;
    if (q.data.unit) client.unit = q.data.unit;
  } else if (q.kind === 'sequence') {
    client.items = q.data.items;
  } else if (q.kind === 'match') {
    let order = shuffled(q.data.right.length, shuffle);
    if (shuffle && order.every((v, i) => v === i) && order.length > 1) order = [...order.slice(1), order[0]]; // tayyor javob bo'lib qolmasin
    key.right = order;
    client.left = q.data.left;
    client.right = order.map((i) => q.data.right[i]);
  } else if (q.kind === 'compare') {
    client.left = q.data.left; client.right = q.data.right;
  }
  return { client, key };
}

// O'quvchi javobini tekshirib, saqlanadigan ko'rinishga keltiradi. Noto'g'ri formatda — xato.
function normalizeGiven(row, key, given) {
  const q = parse(row);
  if (given === null || given === undefined || given === '') return null;
  if (q.kind === 'mcq') {
    const i = Number(given);
    if (!Number.isInteger(i) || i < 0 || i >= q.data.options.length) bad("Javob noto'g'ri");
    return i;
  }
  if (q.kind === 'number' || q.kind === 'expression') {
    const s = String(given).trim().slice(0, 40);
    return s || null;
  }
  if (q.kind === 'sequence') {
    const blanks = q.data.items.filter((x) => x === null).length;
    if (!Array.isArray(given) || given.length !== blanks) bad("Javob noto'g'ri");
    const arr = given.map((x) => String(x ?? '').trim().slice(0, 30));
    return arr.some(Boolean) ? arr : null;
  }
  if (q.kind === 'match') {
    const n = q.data.left.length;
    if (!Array.isArray(given) || given.length !== n) bad("Javob noto'g'ri");
    const arr = given.map((x) => (x === null || x === '' ? null : Number(x)));
    if (arr.some((x) => x !== null && (!Number.isInteger(x) || x < 0 || x >= n))) bad("Javob noto'g'ri");
    return arr.some((x) => x !== null) ? arr : null;
  }
  if (q.kind === 'compare') {
    if (!SIGNS.includes(given)) bad("Javob noto'g'ri");
    return given;
  }
  return null;
}

function isCorrect(row, key, stored) {
  if (stored === null || stored === undefined) return false;
  const q = parse(row);
  switch (q.kind) {
    case 'mcq': return key.order[stored] === q.answer.index;
    case 'number':
    case 'expression': return numericMatch(stored, q.answer.values);
    case 'sequence': return stored.every((v, i) => numericMatch(v, [q.answer.values[i]]));
    case 'match': return stored.every((v, i) => v !== null && key.right[v] === i);
    case 'compare': return stored === q.answer.sign;
    default: return false;
  }
}

// Tahlil uchun: o'quvchi javobi va to'g'ri javob — odam o'qiydigan ko'rinishda
function describe(row, key, stored) {
  const q = parse(row);
  const unit = q.data.unit ? ' ' + q.data.unit : '';
  let user = null, correct = '';
  if (q.kind === 'mcq') {
    const shown = key.order.map((i) => q.data.options[i]);
    const ci = key.order.indexOf(q.answer.index);
    correct = `${LETTERS[ci]}) ${shown[ci]}`;
    if (stored !== null && stored !== undefined) user = `${LETTERS[stored]}) ${shown[stored]}`;
  } else if (q.kind === 'number' || q.kind === 'expression') {
    correct = q.answer.values[0] + unit;
    if (stored) user = stored + unit;
  } else if (q.kind === 'sequence') {
    let k = 0;
    correct = q.data.items.map((x) => (x === null ? `[${q.answer.values[k++]}]` : x)).join(', ');
    if (stored) { k = 0; user = q.data.items.map((x) => (x === null ? `[${stored[k++] || '?'}]` : x)).join(', '); }
  } else if (q.kind === 'match') {
    correct = q.data.left.map((l, i) => `${l} → ${q.data.right[i]}`).join('; ');
    if (stored) user = q.data.left.map((l, i) => `${l} → ${stored[i] === null ? '?' : q.data.right[key.right[stored[i]]]}`).join('; ');
  } else if (q.kind === 'compare') {
    correct = `${q.data.left} ${q.answer.sign} ${q.data.right}`;
    if (stored) user = `${q.data.left} ${stored} ${q.data.right}`;
  }
  return { user, correct };
}

// Snapshot: test boshlangandagi savol nusxasi (tahlil va tekshirish shu nusxa bo'yicha)
const snapshotOf = (row) => JSON.stringify({ id: row.id, grade: row.grade, topic_id: row.topic_id, kind: row.kind, text: row.text, image: row.image,
  data: row.data, answer: row.answer, explanation: row.explanation, steps: row.steps, difficulty: row.difficulty });

// ---------------------------------------------------------------- import / eksport (jadval satrlari)
const SHEET_HEADER = ['sinf', 'mavzu', 'test', 'tur', 'savol', 'A', 'B', 'C', 'D', 'E', 'F', 'javob', 'qoshimcha', 'murakkablik', 'izoh', 'yechim', 'rasm'];
const KIND_ALIASES = { variant: 'mcq', variantli: 'mcq', test: 'mcq', son: 'number', sonli: 'number', ifoda: 'expression', ketma: 'sequence',
  'ketma-ketlik': 'sequence', ketmaketlik: 'sequence', moslash: 'match', moslashtirish: 'match', taqqoslash: 'compare', taqqos: 'compare' };

// Jadval satri → normalize() ga beriladigan obyekt
// lookup: { topic(grade, key), test(grade, key) } — nomi yoki ID bo'yicha topadi
function fromSheetRow(rec, lookup) {
  const kindRaw = String(rec.tur || '').trim().toLowerCase();
  const kind = KINDS[kindRaw] ? kindRaw : KIND_ALIASES[kindRaw];
  if (!kind) bad(`Tur noma'lum: "${rec.tur || ''}" (mcq, number, expression, sequence, match, compare)`);
  const grade = Number(rec.sinf);
  if (![1, 2, 3, 4].includes(grade)) bad('Sinf 1–4 bo\'lishi kerak');
  const tkey = String(rec.mavzu || '').trim();
  if (!tkey) bad('Mavzu ko\'rsatilmagan');
  const topic = lookup.topic(grade, tkey);
  if (!topic) bad(`Mavzu topilmadi: "${tkey}" (${grade}-sinf)`);
  const topic_id = topic.id;
  const testKeys = String(rec.test || '').split(';').map((s) => s.trim()).filter(Boolean);
  if (!testKeys.length) bad('Test ko\'rsatilmagan (savol kamida bitta testga biriktirilishi kerak)');
  const test_ids = testKeys.map((k) => {
    const t = lookup.test(grade, k);
    if (!t) bad(`Test topilmadi: "${k}" (${grade}-sinf). Avval testni yarating.`);
    return t.id;
  });
  const opts = ['A', 'B', 'C', 'D', 'E', 'F'].map((k) => rec[k]).map((v) => String(v ?? '').trim());
  const extra = String(rec.qoshimcha ?? '').trim();
  const ans = String(rec.javob ?? '').trim();
  const base = { grade, topic_id, test_ids, kind, text: rec.savol, difficulty: rec.murakkablik || 1, explanation: rec.izoh, steps: String(rec.yechim || '').split(/\s*\|\s*|\n/), image: rec.rasm };
  if (kind === 'mcq') return { ...base, options: opts.filter(Boolean), correct: ans };
  if (kind === 'number') return { ...base, answers: ans, unit: extra };
  if (kind === 'expression') return { ...base, expr: extra || rec.savol, text: extra ? rec.savol : 'Hisoblang:', answers: ans };
  if (kind === 'sequence') return { ...base, items: extra, answers: ans };
  if (kind === 'match') return { ...base, pairs: opts.filter(Boolean).map((p) => { const [l, ...r] = p.split('='); return { left: l, right: r.join('=') }; }) };
  if (kind === 'compare') { const [l, r] = extra.split('|'); return { ...base, left: l, right: r, sign: ans }; }
  return base;
}

function toSheetRow(row, topicTitle, testTitles = []) {
  const q = parse(row);
  const r = { sinf: q.grade, mavzu: topicTitle || '', test: testTitles.join('; '), tur: q.kind, savol: q.text, javob: '', qoshimcha: '', murakkablik: q.difficulty,
    izoh: q.explanation || '', yechim: q.steps.join(' | '), rasm: q.image && /^(https:\/\/|\/media\/)/.test(q.image) ? q.image : '' };
  const set = (arr) => arr.forEach((v, i) => { r[LETTERS[i]] = v; });
  if (q.kind === 'mcq') { set(q.data.options); r.javob = LETTERS[q.answer.index]; }
  if (q.kind === 'number') { r.javob = q.answer.values.join('; '); r.qoshimcha = q.data.unit || ''; }
  if (q.kind === 'expression') { r.javob = q.answer.values.join('; '); r.qoshimcha = q.data.expr; }
  if (q.kind === 'sequence') { r.qoshimcha = q.data.items.map((x) => (x === null ? '?' : x)).join('; '); r.javob = q.answer.values.join('; '); }
  if (q.kind === 'match') set(q.data.left.map((l, i) => `${l}=${q.data.right[i]}`));
  if (q.kind === 'compare') { r.qoshimcha = `${q.data.left}|${q.data.right}`; r.javob = q.answer.sign; }
  return SHEET_HEADER.map((h) => r[h] ?? '');
}

module.exports = {
  KINDS, LETTERS, normalize, parse, toEditor, buildView, normalizeGiven, isCorrect, describe, snapshotOf,
  SHEET_HEADER, fromSheetRow, toSheetRow, valueOf,
};
