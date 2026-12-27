// 3-sinf 1–8-testlarni platformaga yuklash (bir martalik buyruq, qayta ishga tushirish xavfsiz).
//   node database/imports/yukla-3-sinf.js                  — faqat 3-sinfga ochadi (har bir sinfning o'z testlari bor)
//   node database/imports/yukla-3-sinf.js --grades 1,2,3,4 — barcha sinflarga
// Savollar admin bergan materialdan (PDF testlar) olingan; tasdiqlovchi sifatida SUPERADMIN_TG_IDS dagi
// birinchi admin yoziladi. Superadmin sozlanmagan bo'lsa, hech narsa qilinmaydi.
'use strict';
const config = require('../../server/config');
const db = require('../../server/database/db');
const { toXlsx } = require('../../server/utils/sheets');
const { now } = require('../../server/utils/time');

const argGrades = process.argv.includes('--grades') ? process.argv[process.argv.indexOf('--grades') + 1] : '3';
const grades = [...new Set(String(argGrades).split(',').map(Number).filter((g) => g >= 1 && g <= 4).concat(3))].sort();
const openGrades = grades.length > 1 ? grades.join(',') : null;

const admin = config.superadmins[0];
if (!admin) {
  console.error('[yuklash] SUPERADMIN_TG_IDS sozlanmagan — savollarni tasdiqlaydigan admin yo\'q. Avval uni kiriting.');
  process.exit(1);
}

db.open();
const bank = require('../../server/services/questionbank');
const audit = require('../../server/services/audit');
// Har bir manba: 1–3-testlar, 4-test, 5–6-testlar, 7-test va 8-test (takrorlash). Yangi test qo'shilsa — shu ro'yxatga.
const SOURCES = [require('./3-sinf-01-03-testlar'), require('./3-sinf-04-test'), require('./3-sinf-05-06-testlar'), require('./3-sinf-07-test'), require('./3-sinf-08-test'), require('./3-sinf-10-test'), require('./3-sinf-11-13-testlar'), require('./3-sinf-14-16-testlar'), require('./3-sinf-17-20-testlar'), require('./3-sinf-21-25-testlar'), require('./3-sinf-26-30-testlar')];
const media = require('../../server/services/media');
const TESTS = Object.assign({}, ...SOURCES.map((x) => x.TESTS));
const rows = () => [SOURCES[0].rows()[0], ...SOURCES.flatMap((x) => x.rows().slice(1))];
const actor = { tg_id: admin };
const testId = (title) => db.get('SELECT id FROM tests WHERE grade=3 AND lower(title)=lower(?)', title)?.id;
const attachedCount = (id) => db.get('SELECT COUNT(*) n FROM test_questions WHERE test_id=?', id).n;

// 1) testlar (yo'q bo'lsa yaratiladi)
for (const title of Object.values(TESTS)) {
  if (testId(title)) continue;
  db.run(`INSERT INTO tests(title, description, grade, question_count, time_limit_sec, status, shuffle, open_grades, created_by, created_at, updated_at)
    VALUES(?,?,3,25,2400,'draft',0,?,?,?,?)`, title, "Darslik bo'yicha qiziqarli topshiriqlar: o'ylang, hisoblang va javobni o'zingiz yozing!", openGrades, admin, now(), now());
}

// 2) savollar: faqat hali savoli yo'q testlar uchun import qilinadi (ikki marta yuklanmaydi)
const data = rows();
const need = Object.values(TESTS).filter((t) => attachedCount(testId(t)) === 0);
let imported = [];
if (need.length) {
  const keep = [data[0], ...data.slice(1).filter((r) => need.includes(r[data[0].indexOf('test')]))];
  const file = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + toXlsx(keep).toString('base64');
  const r = bank.importCommit(actor, { name: '3-sinf-01-03-testlar.xlsx', file });
  imported = r.ids;
  bank.setActive(actor, imported, true);
}

// 3) ochish: yangi yuklangan testlar belgilangan sinflarga faol qilinadi (avvalgilarining sozlamasiga tegilmaydi)
for (const title of need) db.run("UPDATE tests SET status='active', open_grades=?, updated_at=? WHERE id=?", openGrades, now(), testId(title));
// 4) avval SVG bilan yuklangan rasmlar PNG ga almashtiriladi (Telegram quizi SVG ni ko'rsatmaydi)
const col = (h) => data[0].indexOf(h);
let pics = 0;
for (const r of data.slice(1)) {
  if (!String(r[col('rasm')]).startsWith('data:image/png')) continue;
  const q = db.get(`SELECT q.id FROM questions q JOIN test_questions tq ON tq.question_id=q.id WHERE tq.test_id=? AND q.text=? AND q.image LIKE '%.svg'`, testId(r[col('test')]), r[col('savol')]);
  if (q) { db.run('UPDATE questions SET image=?, updated_at=? WHERE id=?', media.store(r[col('rasm')]), now(), q.id); pics++; }
}
audit.log(actor, 'test.import_3sinf', null, { imported: imported.length, grades, png: pics });

for (const title of Object.values(TESTS)) {
  const id = testId(title);
  const n = db.get('SELECT COUNT(*) n FROM test_questions tq JOIN questions q ON q.id=tq.question_id WHERE tq.test_id=? AND q.active=1', id).n;
  console.log(`[yuklash] #${id} ${title}: ${n} ta tasdiqlangan savol, ochiq: ${grades.join(', ')}-sinf`);
}
console.log(`[yuklash] yangi import qilingan savollar: ${imported.length}; PNG ga almashtirilgan rasmlar: ${pics}`);
