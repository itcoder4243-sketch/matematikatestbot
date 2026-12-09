// Seed: faqat tuzilma (mavzular). Mavzular jadvali bo'sh bo'lsagina yuklanadi — admin o'zgartirganlari ustidan yozilmaydi.
'use strict';
const { get, run, tx } = require('../../server/database/db');
const TOPICS = require('./topics');

function seedTopics() {
  if (get('SELECT COUNT(*) n FROM topics').n > 0) return 0;
  let n = 0;
  tx(() => {
    for (const [grade, list] of Object.entries(TOPICS)) {
      list.forEach(([title, category, icon], i) => {
        run('INSERT INTO topics(subject_id, grade, title, category, icon, sort, active, created_at) VALUES(1,?,?,?,?,?,1,?)',
          Number(grade), title, category, icon, i + 1, Date.now());
        n++;
      });
    }
  });
  return n;
}

module.exports = { seedTopics };
