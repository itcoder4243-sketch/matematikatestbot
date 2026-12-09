// Sozlamalar: .env faylidan va muhit o'zgaruvchilaridan o'qiladi.
// Maxfiy qiymatlar (BOT_TOKEN) faqat shu yerda turadi va hech qachon logga yoki frontendga chiqmaydi.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');

const ROOT = path.resolve(__dirname, '..', '..');

// .env ni o'qiymiz, lekin tashqaridan berilgan (Railway, test) qiymatlarni almashtirmaymiz
const envFile = path.join(ROOT, '.env');
if (!process.env.SKIP_DOTENV && fs.existsSync(envFile)) {
  const parsed = util.parseEnv(fs.readFileSync(envFile, 'utf8'));
  for (const [k, v] of Object.entries(parsed)) if (process.env[k] === undefined) process.env[k] = v;
}

const env = process.env;
const ids = (v) => String(v || '').split(/[\s,;]+/).filter(Boolean).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
const num = (v, d) => (v === undefined || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
const isProd = env.NODE_ENV === 'production';

const config = {
  ROOT,
  port: num(env.PORT, 8080),
  dataDir: path.resolve(ROOT, env.DATA_DIR || 'data'),
  botToken: String(env.BOT_TOKEN || '').trim(),
  appUrl: String(env.APP_URL || '').trim().replace(/\/+$/, ''),
  superadmins: ids(env.SUPERADMIN_TG_IDS),
  tgApi: String(env.TG_API || 'https://api.telegram.org').replace(/\/+$/, ''),
  sessionTtlMs: num(env.SESSION_TTL_HOURS, 168) * 3600e3,
  backupKeep: num(env.BACKUP_KEEP, 14),
  seedOnStart: env.SEED_ON_START !== '0',
  // Telegram'siz kirish faqat lokal sinovda va faqat production bo'lmaganda
  devMode: env.DEV_MODE === '1' && !isProd,
  isProd,
  migrationsDir: path.join(ROOT, 'database', 'migrations'),
  miniappDir: path.join(ROOT, 'miniapp'),
  pollTimeoutSec: 25,
};
config.dbFile = path.join(config.dataDir, 'math.db');
config.backupDir = path.join(config.dataDir, 'backups');

module.exports = config;
