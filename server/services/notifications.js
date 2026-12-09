// Bildirishnomalar faqat Mini App ichida ko'rinadi. Bot hech kimga o'zicha xabar yubormaydi.
'use strict';
const { run, all, get } = require('../database/db');
const { now } = require('../utils/time');

function push(userId, kind, title, body = null) {
  run('INSERT INTO notifications(user_id, grade, kind, title, body, created_at) VALUES(?,?,?,?,?,?)', userId, null, kind, title, body, now());
}

// Hammaga (grade = null) yoki bitta sinfga e'lon
function broadcast(grade, title, body) {
  run('INSERT INTO notifications(user_id, grade, kind, title, body, created_at) VALUES(NULL,?,?,?,?,?)', grade || null, 'announce', title, body, now());
}

function listFor(user, limit = 30) {
  const rows = all(`SELECT id, kind, title, body, created_at FROM notifications
    WHERE user_id=? OR (user_id IS NULL AND (grade IS NULL OR grade=?))
    ORDER BY id DESC LIMIT ?`, user.id, user.grade, limit);
  return rows.map((r) => ({ ...r, unread: r.id > user.notif_seen_id }));
}

function unreadCount(user) {
  return get(`SELECT COUNT(*) n FROM notifications WHERE id > ? AND (user_id=? OR (user_id IS NULL AND (grade IS NULL OR grade=?)))`,
    user.notif_seen_id, user.id, user.grade).n;
}

function markRead(user) {
  const m = get('SELECT MAX(id) m FROM notifications').m || 0;
  run('UPDATE users SET notif_seen_id=? WHERE id=?', m, user.id);
}

const listBroadcasts = () => all('SELECT * FROM notifications WHERE user_id IS NULL ORDER BY id DESC LIMIT 50');
const removeBroadcast = (id) => run('DELETE FROM notifications WHERE id=? AND user_id IS NULL', id);

module.exports = { push, broadcast, listFor, unreadCount, markRead, listBroadcasts, removeBroadcast };
