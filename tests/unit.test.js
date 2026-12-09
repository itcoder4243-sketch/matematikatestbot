// Birlik testlari: javob tekshiruvi, initData imzosi, Excel/CSV, savol normalizatsiyasi
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../server/utils/mathcheck');
const T = require('../server/auth/telegram');
const S = require('../server/utils/sheets');
const Q = require('../server/services/questions');

const TOKEN = '42:unit-test-token';
const signed = (fields, token = TOKEN) => {
  const p = new URLSearchParams(fields);
  p.set('hash', T.signInitData(p, token));
  return p.toString();
};

test('mathcheck: sonli javoblar turli yozuvda qabul qilinadi', () => {
  const ok = [['12', '12'], ['0,5', '1/2'], ['0.5', '1/2'], ['1 1/2', '1.5'], ['12 sm', '12'], ["24 so'm", '24'], ['x = 5', '5'], ['3x4', '12'], ['36:4+5×3', '24'], [' 007 ', '7']];
  for (const [given, right] of ok) assert.equal(M.numericMatch(given, [right]), true, `${given} = ${right}`);
  for (const [given, right] of [['13', '12'], ['', '0'], ['abc', '5'], ['1/3', '0.33']]) assert.equal(M.numericMatch(given, [right]), false, `${given} ≠ ${right}`);
  assert.equal(M.numericMatch('8', ['7', '8']), true, 'bir nechta to\'g\'ri javob');
});

test('mathcheck: ifoda hisoblash xavfsiz (kod bajarilmaydi)', () => {
  assert.equal(M.evalExpr('2+3*4'), 14);
  assert.equal(M.evalExpr('(2+3)*4'), 20);
  for (const evil of ['process.exit()', 'constructor', '1;2', 'require("fs")', '__proto__']) assert.ok(M.evalExpr(evil) === null || Number.isNaN(M.evalExpr(evil)), evil);
});

test('initData: to\'g\'ri imzo qabul qilinadi', () => {
  const r = T.verifyInitData(signed({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 7, first_name: 'Ali' }) }), TOKEN);
  assert.equal(r.ok, true);
  assert.equal(r.user.tg_id, 7);
});

test("initData: soxta, o'zgartirilgan va eskirgan ma'lumot rad etiladi", () => {
  const now = Math.floor(Date.now() / 1000);
  const good = signed({ auth_date: String(now), user: JSON.stringify({ id: 7 }) });
  assert.equal(T.verifyInitData(good, 'other:token').reason, 'bad_hash', 'boshqa token');
  assert.equal(T.verifyInitData(good.replace('%22id%22%3A7', '%22id%22%3A8'), TOKEN).reason, 'bad_hash', "user o'zgartirilgan");
  assert.equal(T.verifyInitData(signed({ auth_date: String(now - 25 * 3600), user: JSON.stringify({ id: 7 }) }), TOKEN).reason, 'expired', '24 soatdan eski');
  assert.equal(T.verifyInitData('user=%7B%7D', TOKEN).reason, 'no_hash');
  assert.equal(T.verifyInitData('', TOKEN).ok, false);
  assert.equal(T.verifyInitData(good, '').reason, 'no_token');
});

test('sheets: XLSX va CSV yozib-o\'qish (unicode, ;, qo\'shtirnoq)', () => {
  const rows = [['sinf', 'savol', 'javob'], ['3', "Olma 'qizil'; \"katta\" × 2", '1/2'], ['4', "O'zbekcha ʻgʼ matn", '']];
  assert.deepEqual(S.parseXlsx(S.toXlsx(rows)).map((r) => r.map(String)), rows);
  assert.deepEqual(S.parseCsv(S.toCsv(rows)).map((r) => r.map(String)), rows);
});

test('sheets: CSV formula-injection himoyasi', () => {
  const csv = S.toCsv([['a'], ['=HYPERLINK("x")'], ['+1'], ['@cmd']]);
  for (const line of csv.replace(/^﻿/, '').split(/\r?\n/).slice(1).filter(Boolean)) assert.ok(!/^"?[=+@]/.test(line), line);
});

test('questions.normalize: barcha 6 tur va majburiy maydonlar', () => {
  const base = { grade: 3, topic_id: 1, difficulty: 2 };
  assert.equal(JSON.parse(Q.normalize({ ...base, kind: 'mcq', text: 'S?', options: ['1', '2'], correct: 'B' }).answer).index, 1);
  assert.deepEqual(JSON.parse(Q.normalize({ ...base, kind: 'number', text: 'S?', answers: '12; 12,0' }).answer).values, ['12', '12,0']);
  assert.equal(JSON.parse(Q.normalize({ ...base, kind: 'expression', text: '', expr: '2+2', answers: ['4'] }).data).expr, '2+2');
  assert.deepEqual(JSON.parse(Q.normalize({ ...base, kind: 'sequence', text: 'S', items: '2; 4; ?; 8', answers: ['6'] }).data).items, ['2', '4', null, '8']);
  assert.equal(JSON.parse(Q.normalize({ ...base, kind: 'match', text: 'S', pairs: [{ left: 'a', right: '1' }, { left: 'b', right: '2' }] }).data).right.length, 2);
  assert.equal(JSON.parse(Q.normalize({ ...base, kind: 'compare', text: '', left: '3', right: '4', sign: '<' }).answer).sign, '<');
  // Javobni admin kiritmasa — saqlanmaydi (server o'zi hisoblab qo'ymaydi)
  assert.throws(() => Q.normalize({ ...base, kind: 'expression', expr: '2+2' }), /javob/i);
  assert.throws(() => Q.normalize({ ...base, kind: 'number', text: 'S?' }), /javob/i);
  assert.throws(() => Q.normalize({ ...base, kind: 'mcq', text: 'S?', options: ['1', '2'] }), /variant/i);
  assert.throws(() => Q.normalize({ ...base, kind: 'compare', left: '1', right: '2' }), /belgi/i);
  assert.throws(() => Q.normalize({ ...base, topic_id: null, kind: 'number', text: 'S', answers: ['1'] }), /Mavzu/);
  assert.throws(() => Q.normalize({ ...base, kind: 'number', text: 'S', answers: ['1'], image: 'javascript:alert(1)' }), /Rasm/);
  assert.equal(Q.normalize({ ...base, kind: 'number', text: 'S', answers: ['1'] }).active, 0, "standart holat — qoralama");
});

test("questions.buildView: mijozga to'g'ri javob yuborilmaydi", () => {
  const row = { kind: 'mcq', text: 'S', data: JSON.stringify({ options: ['a', 'b', 'c', 'd'] }), answer: JSON.stringify({ index: 2 }), steps: '[]', difficulty: 1 };
  const { client, key } = Q.buildView(row);
  assert.equal(JSON.stringify(client).includes('index'), false);
  assert.equal(client.options.length, 4);
  assert.equal(Q.isCorrect(row, key, key.order.indexOf(2)), true);
  assert.equal(Q.isCorrect(row, key, key.order.indexOf(0)), false);
});
