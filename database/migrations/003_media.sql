-- Savol rasmlari bir marta saqlanadi (sha256 bo'yicha). Savol va test urinishlari faqat /media/<id>.<ext>
-- havolasini saqlaydi — avval har bir urinish rasmlarning base64 nusxasini bazaga qayta yozardi.
CREATE TABLE media(
  id TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at INTEGER NOT NULL
);
