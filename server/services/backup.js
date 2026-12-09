// Zaxira nusxa va tiklash. Nusxa VACUUM INTO bilan olinadi — server ishlab turganda ham izchil.
// Tiklashdan oldin joriy baza avtomatik saqlab qo'yiladi (pre-restore-...), ya'ni tiklashni ham qaytarsa bo'ladi.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const db = require('../database/db');
const config = require('../config');
const { bad, notFound } = require('../utils/http');
const { dayKey } = require('../utils/time');
const settings = require('./settings');

const REQUIRED = ['users', 'questions', 'tests', 'topics', 'test_attempts', 'admins', 'schema_migrations'];
const SAFE_NAME = /^[\w.\-]+\.db$/;

function dir() { fs.mkdirSync(config.backupDir, { recursive: true }); return config.backupDir; }

function create(prefix = 'manual') {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const name = `${prefix}-${stamp}.db`;
  db.vacuumInto(path.join(dir(), name));
  return name;
}

// Kunlik avtomatik nusxa; eskilari o'chiriladi (BACKUP_KEEP ta qoladi)
function daily() {
  const name = `auto-${dayKey()}.db`;
  const target = path.join(dir(), name);
  if (fs.existsSync(target)) return null;
  db.vacuumInto(target);
  const autos = fs.readdirSync(dir()).filter((f) => /^auto-.*\.db$/.test(f)).sort();
  for (const f of autos.slice(0, Math.max(0, autos.length - config.backupKeep))) fs.unlinkSync(path.join(dir(), f));
  return name;
}

function list() {
  return fs.readdirSync(dir()).filter((f) => SAFE_NAME.test(f)).map((f) => {
    const st = fs.statSync(path.join(dir(), f));
    return { name: f, size: st.size, created_at: st.mtimeMs };
  }).sort((a, b) => b.created_at - a.created_at);
}

function fileOf(name) {
  if (!SAFE_NAME.test(String(name))) bad("Fayl nomi noto'g'ri");
  const p = path.join(dir(), name);
  if (!fs.existsSync(p)) notFound('Zaxira fayli topilmadi');
  return p;
}

const read = (name) => fs.readFileSync(fileOf(name));

// Butun bazaning hozirgi holati (yuklab olish uchun)
function snapshotBuffer() {
  const tmp = path.join(dir(), `.download-${process.pid}-${Date.now()}.db`);
  db.vacuumInto(tmp);
  try { return fs.readFileSync(tmp); } finally { fs.unlinkSync(tmp); }
}

function validateFile(file) {
  const head = Buffer.alloc(16);
  const fd = fs.openSync(file, 'r');
  try { fs.readSync(fd, head, 0, 16, 0); } finally { fs.closeSync(fd); }
  if (head.toString('latin1') !== 'SQLite format 3\u0000') bad('Bu SQLite baza fayli emas');
  let t;
  try {
    t = new DatabaseSync(file, { readOnly: true });
    const ok = t.prepare('PRAGMA integrity_check').get();
    if (Object.values(ok)[0] !== 'ok') bad('Baza fayli buzilgan');
    const tables = new Set(t.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name));
    const missing = REQUIRED.filter((x) => !tables.has(x));
    if (missing.length) bad(`Bu fayl ushbu platformaning bazasi emas (yo'q jadvallar: ${missing.join(', ')})`);
  } catch (e) {
    if (e.code === 400) throw e;
    bad(`Faylni ochib bo'lmadi: ${e.message}`);
  } finally { try { t?.close(); } catch { /* ochilmagan */ } }
}

function restoreFrom(srcFile) {
  validateFile(srcFile);
  const safety = create('pre-restore');
  db.close();
  try {
    for (const ext of ['-wal', '-shm']) { try { fs.unlinkSync(config.dbFile + ext); } catch { /* yo'q */ } }
    fs.copyFileSync(srcFile, config.dbFile);
  } finally {
    db.open(); // yangi (yoki xato bo'lsa — eski) bazani ochamiz; yetishmayotgan migratsiyalar qo'llanadi
    settings.resetCache();
  }
  return { safety };
}

function restoreUpload(base64) {
  const m = /^data:[^;]*;base64,([A-Za-z0-9+/=]+)$/.exec(String(base64 || ''));
  if (!m) bad('Fayl yuborilmadi');
  const buf = Buffer.from(m[1], 'base64');
  const tmp = path.join(dir(), `.upload-${Date.now()}.db`);
  fs.writeFileSync(tmp, buf);
  try { return restoreFrom(tmp); } finally { try { fs.unlinkSync(tmp); } catch { /* o'chgan */ } }
}

const restoreStored = (name) => restoreFrom(fileOf(name));
const remove = (name) => fs.unlinkSync(fileOf(name));

module.exports = { create, daily, list, read, snapshotBuffer, restoreUpload, restoreStored, remove, validateFile };
