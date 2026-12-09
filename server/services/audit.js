// Audit jurnali: adminlarning barcha o'zgartiruvchi amallari yoziladi.
'use strict';
const { run, all } = require('../database/db');
const { now } = require('../utils/time');

function log(actor, action, target = null, details = null, ip = null) {
  run('INSERT INTO audit_logs(actor_tg_id, action, target, details, ip, created_at) VALUES(?,?,?,?,?,?)',
    actor?.tg_id ?? actor ?? null, action, target == null ? null : String(target),
    details == null ? null : JSON.stringify(details).slice(0, 2000), ip, now());
}

function list({ limit = 100, before = null } = {}) {
  return all(`SELECT a.*, COALESCE(ad.name, u.display_name, u.first_name) actor_name FROM audit_logs a
    LEFT JOIN admins ad ON ad.tg_id=a.actor_tg_id LEFT JOIN users u ON u.tg_id=a.actor_tg_id
    WHERE (? IS NULL OR a.id < ?) ORDER BY a.id DESC LIMIT ?`, before, before, Math.min(500, limit));
}

module.exports = { log, list };
