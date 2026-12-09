// PRESIDENT SCHOOL MATHEMATICS — kirish nuqtasi.
// Server, ma'lumotlar bazasi va Telegram bot (long polling) shu yerdan ishga tushadi.
'use strict';
const { startApp } = require('./server/app');

startApp().catch((e) => {
  console.error('[start] ishga tushmadi:', e);
  process.exit(1);
});
