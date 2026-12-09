// Savol rasmlari: base64 data-URL bazadagi media jadvaliga bir marta yoziladi, savolda esa qisqa havola qoladi.
// Rasm /media/<id>.<ext> orqali uzoq muddatli kesh bilan beriladi (mazmun o'zgarsa id ham o'zgaradi).
'use strict';
const crypto = require('node:crypto');
const { run, get, all, tx } = require('../database/db');

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg' };
const DATA_RE = /^data:(image\/(?:png|jpe?g|gif|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/;
const URL_RE = /^\/media\/([0-9a-f]{32})\.(png|jpg|gif|webp|svg)$/;

// data-URL bo'lsa saqlaydi va havolani qaytaradi; boshqa qiymat (https, /media/...) o'zgarmaydi
function store(v) {
  const m = DATA_RE.exec(v || '');
  if (!m) return v;
  const mime = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  const buf = Buffer.from(m[2], 'base64');
  const id = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32);
  run('INSERT OR IGNORE INTO media(id, mime, data, created_at) VALUES(?,?,?,?)', id, mime, buf, Date.now());
  return `/media/${id}.${EXT[mime]}`;
}

const isMediaUrl = (v) => URL_RE.test(v || '');
const exists = (v) => { const m = URL_RE.exec(v || ''); return !!(m && get('SELECT 1 FROM media WHERE id=?', m[1])); };

function read(file) {
  const m = /^([0-9a-f]{32})\.(png|jpg|gif|webp|svg)$/.exec(file || '');
  return m ? get('SELECT id, mime, data FROM media WHERE id=?', m[1]) : null;
}

// Eski ma'lumotlar: savollar va urinish nusxalaridagi ichki base64 rasmlarni havolaga almashtirish (bir martalik, takrorlansa zararsiz)
function migrateInline() {
  let n = 0;
  tx(() => {
    for (const q of all("SELECT id, image FROM questions WHERE image LIKE 'data:%'")) { run('UPDATE questions SET image=? WHERE id=?', store(q.image), q.id); n++; }
    for (const r of all(`SELECT id, snapshot FROM attempt_answers WHERE snapshot LIKE '%"image":"data:%'`)) {
      const s = JSON.parse(r.snapshot);
      s.image = store(s.image);
      run('UPDATE attempt_answers SET snapshot=? WHERE id=?', JSON.stringify(s), r.id);
      n++;
    }
  });
  if (n) console.log(`[media] ichki rasmlar havolaga o'tkazildi: ${n} ta yozuv`);
  return n;
}

module.exports = { store, isMediaUrl, exists, read, migrateInline };
