// SQLite ulanishi (node:sqlite), migratsiyalar va kichik yordamchilar.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('../config');

let db = null;
let stmts = new Map();
let txDepth = 0;

function open(file = config.dbFile) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  stmts = new Map();
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;');
  migrate();
  return db;
}

function close() {
  if (!db) return;
  try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* yopilayotgan baza */ }
  db.close();
  db = null;
  stmts = new Map();
}

const raw = () => db;

// Parametrlar: undefined → NULL, boolean → 0/1 (node:sqlite ularni qabul qilmaydi)
const nn = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
function prep(sql) {
  let s = stmts.get(sql);
  if (!s) { s = db.prepare(sql); stmts.set(sql, s); }
  return s;
}
const all = (sql, ...p) => prep(sql).all(...p.map(nn));
const get = (sql, ...p) => prep(sql).get(...p.map(nn));
const run = (sql, ...p) => prep(sql).run(...p.map(nn));

// Tranzaksiya. Ichma-ich chaqirilsa SAVEPOINT ishlatiladi.
function tx(fn) {
  const sp = `sp${txDepth}`;
  db.exec(txDepth ? `SAVEPOINT ${sp}` : 'BEGIN IMMEDIATE');
  txDepth++;
  try {
    const r = fn();
    txDepth--;
    db.exec(txDepth ? `RELEASE ${sp}` : 'COMMIT');
    return r;
  } catch (e) {
    txDepth--;
    db.exec(txDepth ? `ROLLBACK TO ${sp}; RELEASE ${sp}` : 'ROLLBACK');
    throw e;
  }
}

// database/migrations/NNN_nomi.sql — har biri bir marta, tranzaksiyada qo'llanadi
function migrate() {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, name TEXT, applied_at INTEGER NOT NULL)');
  const done = new Set(all('SELECT version FROM schema_migrations').map((r) => r.version));
  const files = fs.readdirSync(config.migrationsDir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
  for (const f of files) {
    const version = Number(f.split('_')[0]);
    if (done.has(version)) continue;
    const sql = fs.readFileSync(path.join(config.migrationsDir, f), 'utf8');
    tx(() => {
      db.exec(sql);
      run('INSERT INTO schema_migrations(version, name, applied_at) VALUES(?,?,?)', version, f, Date.now());
    });
    console.log(`[db] migratsiya: ${f}`);
  }
}

// Zaxira nusxa: ishlayotgan bazadan izchil nusxa
function vacuumInto(target) {
  db.exec(`VACUUM INTO '${String(target).replace(/'/g, "''")}'`);
}

module.exports = { open, close, raw, all, get, run, tx, vacuumInto };
