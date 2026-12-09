// Vaqt: barcha "kun" hisoblari O'zbekiston vaqti (UTC+5, yozgi vaqt yo'q) bo'yicha.
'use strict';
const TZ_OFFSET = 5 * 3600e3;
const DAY = 24 * 3600e3;

const now = () => Date.now();
const dayKey = (ms = now()) => new Date(ms + TZ_OFFSET).toISOString().slice(0, 10);
const addDays = (key, n) => dayKey(Date.parse(key + 'T00:00:00Z') - TZ_OFFSET + n * DAY);
// Kun boshining Unix vaqti (Toshkent yarim tuni)
const dayStart = (key = dayKey()) => Date.parse(key + 'T00:00:00Z') - TZ_OFFSET;
// Joriy haftaning dushanbasi
function weekStartKey(ms = now()) {
  const d = new Date(ms + TZ_OFFSET);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = dushanba
  return dayKey(ms - dow * DAY);
}

module.exports = { now, dayKey, addDays, dayStart, weekStartKey, DAY };
