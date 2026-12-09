// Autentifikatsiya va rollar. Rol frontenddan olinmaydi — har so'rovda bazadan aniqlanadi.
'use strict';
const sessions = require('../auth/sessions');
const { get, run } = require('../database/db');
const { HttpError } = require('../utils/http');
const { now } = require('../utils/time');
const settings = require('../services/settings');
const access = require('../services/access');
const admins = require('../services/admins');

const err = (code, message, reason) => Object.assign(new HttpError(code, message), { reason });

// level: 'session' — har qanday kirgan foydalanuvchi; 'user' — sinfi tanlangan o'quvchi; 'admin' | 'super'
async function authenticate(req, level) {
  const token = sessions.tokenFrom(req);
  const s = sessions.lookup(token);
  if (!s) throw err(401, 'Kirish talab qilinadi', 'auth');
  const user = get('SELECT * FROM users WHERE id=?', s.user_id);
  if (!user) { sessions.revoke(token); throw err(401, 'Kirish talab qilinadi', 'auth'); }
  if (user.blocked) { sessions.revokeUser(user.id); throw err(403, 'Kirishingiz admin tomonidan vaqtincha cheklangan. Ustozingizga murojaat qiling.', 'blocked'); }

  const role = admins.roleOf(user.tg_id);
  if (level === 'admin' || level === 'super') {
    // Ro'yxatdan chiqarilgan admin sessiyasi shu yerda bekor qilinadi
    if (!role) { sessions.revoke(token); throw err(401, 'Siz endi admin emassiz', 'not_admin'); }
    if (level === 'super' && role !== 'super') throw err(403, 'Bu amalni faqat superadmin bajara oladi', 'not_super');
  } else if (!role) {
    if (settings.get('maintenance')) throw err(503, 'Platformada texnik ishlar olib borilmoqda. Birozdan so\'ng qayting!', 'maintenance');
    // Yopiq guruh rejimi: a'zolik vaqti-vaqti bilan qayta tekshiriladi. Telegram vaqtincha javob bermasa — bloklanmaydi.
    if (!settings.get('open_access') && settings.get('group_id') && now() - (user.tg_checked_at || 0) > access.RECHECK_MS) {
      const m = await access.membership(user.tg_id);
      if (m === 'no') { sessions.revokeUser(user.id); throw err(401, "Siz yopiq guruh a'zosi emassiz. Kirish yopildi.", 'not_member'); }
      if (m === 'yes') run('UPDATE users SET tg_checked_at=? WHERE id=?', now(), user.id);
    }
  }
  if (level === 'user' && !user.grade) throw err(428, 'Avval sinfingizni tanlang', 'no_grade');
  if (!user.last_seen_at || now() - user.last_seen_at > 60e3) run('UPDATE users SET last_seen_at=? WHERE id=?', now(), user.id);
  return { user, role, token, admin: role ? { tg_id: user.tg_id, role, user_id: user.id } : null };
}

module.exports = { authenticate };
