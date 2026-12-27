// Boshqa sinflarning mavzu testlari (har bir mavzuga alohida test) — platformaga yuklash.
// Bir martalik buyruq, qayta ishga tushirish xavfsiz: savoli bor test qayta yuklanmaydi.
//   node database/imports/yukla-mavzular.js
// Har bir test faqat o'z sinfiga ochiladi. Tasdiqlovchi sifatida SUPERADMIN_TG_IDS dagi birinchi admin yoziladi.
'use strict';
const config = require('../../server/config');
const db = require('../../server/database/db');
const { toXlsx } = require('../../server/utils/sheets');
const { now } = require('../../server/utils/time');

const admin = config.superadmins[0];
if (!admin) {
  console.error('[yuklash] SUPERADMIN_TG_IDS sozlanmagan — savollarni tasdiqlaydigan admin yo\'q. Avval uni kiriting.');
  process.exit(1);
}

db.open();
const bank = require('../../server/services/questionbank');
const audit = require('../../server/services/audit');
// Har bir manba: { GRADE, MINUTES, TESTS: { kalit: nomi }, rows() }. Yangi sinf qo'shilsa — shu ro'yxatga.
const SOURCES = [require('./1-sinf-mavzular'), require('./2-sinf-mavzular'), require('./4-sinf-mavzular'), require('./4-sinf-prezident')];
const actor = { tg_id: admin };
const testId = (grade, title) => db.get('SELECT id FROM tests WHERE grade=? AND lower(title)=lower(?)', grade, title)?.id;
const attached = (id) => db.get('SELECT COUNT(*) n FROM test_questions WHERE test_id=?', id).n;

let total = 0;
for (const src of SOURCES) {
  const data = src.rows();
  const col = data[0].indexOf('test');
  const titles = Object.values(src.TESTS);
  for (const title of titles) {
    if (testId(src.GRADE, title)) continue;
    const n = data.slice(1).filter((r) => r[col] === title).length;
    db.run(`INSERT INTO tests(title, description, grade, question_count, time_limit_sec, status, shuffle, open_grades, created_by, created_at, updated_at)
      VALUES(?,?,?,?,?,'draft',1,NULL,?,?,?)`, title, "Mavzu bo'yicha qiziqarli topshiriqlar: o'ylang, hisoblang va javobni o'zingiz yozing!",
    src.GRADE, n, src.MINUTES * 60, admin, now(), now());
  }
  const need = titles.filter((t) => attached(testId(src.GRADE, t)) === 0);
  if (need.length) {
    const keep = [data[0], ...data.slice(1).filter((r) => need.includes(r[col]))];
    const file = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + toXlsx(keep).toString('base64');
    const r = bank.importCommit(actor, { name: `${src.GRADE}-sinf-mavzular.xlsx`, file });
    bank.setActive(actor, r.ids, true);
    for (const t of need) db.run("UPDATE tests SET status='active', updated_at=? WHERE id=?", now(), testId(src.GRADE, t));
    total += r.ids.length;
  }
  for (const title of titles) {
    const id = testId(src.GRADE, title);
    const n = db.get('SELECT COUNT(*) n FROM test_questions tq JOIN questions q ON q.id=tq.question_id WHERE tq.test_id=? AND q.active=1', id).n;
    console.log(`[yuklash] #${id} ${title}: ${n} ta tasdiqlangan savol (${src.GRADE}-sinf)`);
  }
}
audit.log(actor, 'test.import_mavzular', null, { imported: total });
console.log(`[yuklash] yangi import qilingan savollar: ${total}`);
