// Qo'lda ishga tushirish: npm run seed  (mavzular tuzilmasini yuklaydi, savollar yuklanmaydi)
'use strict';
const db = require('../../server/database/db');
const { seedTopics } = require('./index');
const { seedAchievements } = require('../../server/services/gamification');

db.open();
seedAchievements();
const n = seedTopics();
console.log(n ? `Mavzular yuklandi: ${n} ta` : 'Mavzular allaqachon mavjud — hech narsa o\'zgarmadi');
db.close();
