// Adminlar va rollar. Rol faqat serverda, bazadagi adminlar jadvalidan aniqlanadi.
// SUPERADMIN_TG_IDS dagilar har ishga tushishda superadmin sifatida tiklanadi.
'use strict';
const { get, all, run } = require('../database/db');
const config = require('../config');
const { now } = require('../utils/time');
const { bad, forbidden, notFound } = require('../utils/http');

function bootstrap() {
  for (const id of config.superadmins) {
    const a = get('SELECT * FROM admins WHERE tg_id=?', id);
    if (!a) run("INSERT INTO admins(tg_id, name, role, created_at) VALUES(?, 'Superadmin', 'super', ?)", id, now());
    else if (a.role !== 'super') run("UPDATE admins SET role='super' WHERE tg_id=?", id);
  }
}

const roleOf = (tgId) => get('SELECT role FROM admins WHERE tg_id=?', tgId)?.role || null;

function list() {
  return all(`SELECT a.id, a.tg_id, a.role, a.created_at, a.added_by,
      COALESCE(a.name, u.display_name, TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,''))) name,
      u.username, u.photo_url, (SELECT MAX(s.last_used_at) FROM sessions s WHERE s.user_id=u.id) last_active
    FROM admins a LEFT JOIN users u ON u.tg_id=a.tg_id ORDER BY a.role='super' DESC, a.created_at`)
    .map((a) => ({ ...a, from_env: config.superadmins.includes(a.tg_id) }));
}

function add(actor, { tg_id, name, role }) {
  const id = Number(tg_id);
  if (!Number.isSafeInteger(id) || id <= 0) bad("Telegram ID noto'g'ri (faqat raqam)");
  if (!['super', 'admin'].includes(role)) bad("Rol noto'g'ri");
  if (get('SELECT 1 FROM admins WHERE tg_id=?', id)) bad("Bu foydalanuvchi allaqachon admin");
  run('INSERT INTO admins(tg_id, name, role, added_by, created_at) VALUES(?,?,?,?,?)', id, String(name || '').trim().slice(0, 80) || null, role, actor.tg_id, now());
  return get('SELECT * FROM admins WHERE tg_id=?', id);
}

function setRole(actor, tgId, role) {
  const a = get('SELECT * FROM admins WHERE tg_id=?', tgId);
  if (!a) notFound('Admin topilmadi');
  if (!['super', 'admin'].includes(role)) bad("Rol noto'g'ri");
  if (a.tg_id === actor.tg_id && role !== 'super') forbidden("O'zingizni oddiy admin darajasiga tushira olmaysiz");
  if (config.superadmins.includes(a.tg_id) && role !== 'super') forbidden('Bu superadmin server sozlamasida (SUPERADMIN_TG_IDS) belgilangan');
  run('UPDATE admins SET role=? WHERE tg_id=?', role, tgId);
}

function remove(actor, tgId) {
  const a = get('SELECT * FROM admins WHERE tg_id=?', tgId);
  if (!a) notFound('Admin topilmadi');
  if (a.tg_id === actor.tg_id) forbidden("O'zingizni adminlar ro'yxatidan o'chira olmaysiz");
  if (config.superadmins.includes(a.tg_id)) forbidden('Bu superadmin server sozlamasida (SUPERADMIN_TG_IDS) belgilangan');
  run('DELETE FROM admins WHERE tg_id=?', tgId);
  // Sessiya keyingi so'rovda rol tekshiruvidan o'tmaydi — admin panel darhol yopiladi
}

module.exports = { bootstrap, roleOf, list, add, setRole, remove };
