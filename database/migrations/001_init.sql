-- PRESIDENT SCHOOL MATHEMATICS — boshlang'ich sxema
-- Vaqtlar: millisekund (Unix epoch). Kunlar: 'YYYY-MM-DD' (Asia/Tashkent).

CREATE TABLE classes(
  id INTEGER PRIMARY KEY CHECK(id BETWEEN 1 AND 4),
  name TEXT NOT NULL,
  title TEXT,
  color TEXT,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE subjects(
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE users(
  id INTEGER PRIMARY KEY,
  tg_id INTEGER NOT NULL UNIQUE,
  first_name TEXT,
  last_name TEXT,
  username TEXT,
  photo_url TEXT,
  display_name TEXT,                 -- admin tahrirlagan ism (bo'lmasa Telegram ismi)
  grade INTEGER REFERENCES classes(id),
  blocked INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_active_day TEXT,
  notif_seen_id INTEGER NOT NULL DEFAULT 0,
  tg_checked_at INTEGER,             -- yopiq guruh a'zoligi oxirgi tekshirilgan vaqt
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER
);
CREATE INDEX ix_users_grade_xp ON users(grade, xp DESC);
CREATE INDEX ix_users_xp ON users(xp DESC);

CREATE TABLE admins(
  id INTEGER PRIMARY KEY,
  tg_id INTEGER NOT NULL UNIQUE,
  name TEXT,
  role TEXT NOT NULL CHECK(role IN ('super','admin')),
  added_by INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions(
  token_hash TEXT PRIMARY KEY,       -- tokenning o'zi emas, SHA-256 xeshi saqlanadi
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_used_at INTEGER,
  ip TEXT
);
CREATE INDEX ix_sessions_user ON sessions(user_id);
CREATE INDEX ix_sessions_exp ON sessions(expires_at);

CREATE TABLE topics(
  id INTEGER PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects(id),
  grade INTEGER NOT NULL REFERENCES classes(id),
  title TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  category TEXT,                     -- numbers | arithmetic | logic | geometry | text | pattern | fraction | equation | measure | olympiad
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX ix_topics_grade ON topics(grade, sort);

CREATE TABLE questions(
  id INTEGER PRIMARY KEY,
  grade INTEGER NOT NULL REFERENCES classes(id),
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK(kind IN ('mcq','number','expression','sequence','match','compare')),
  text TEXT NOT NULL,
  image TEXT,
  data TEXT NOT NULL DEFAULT '{}',   -- turga xos ma'lumot (variantlar, ketma-ketlik, juftliklar...)
  answer TEXT NOT NULL,              -- to'g'ri javob (JSON). Hech qachon test davomida frontendga berilmaydi
  explanation TEXT,
  steps TEXT,                        -- bosqichma-bosqich yechim (JSON massiv)
  difficulty INTEGER NOT NULL DEFAULT 1 CHECK(difficulty BETWEEN 1 AND 3),
  -- Savol faqat admin tasdiqlagandan keyin (active=1) o'quvchilarga ko'rinadi. 0 — qoralama yoki faolsizlantirilgan.
  active INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER,                -- kiritgan adminning Telegram ID si
  approved_by INTEGER,               -- tasdiqlagan admin
  approved_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER
);
CREATE INDEX ix_q_grade_topic ON questions(grade, topic_id, active);

CREATE TABLE tests(
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  grade INTEGER NOT NULL REFERENCES classes(id),
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  question_count INTEGER NOT NULL DEFAULT 10 CHECK(question_count BETWEEN 1 AND 100),
  time_limit_sec INTEGER NOT NULL DEFAULT 600 CHECK(time_limit_sec BETWEEN 30 AND 14400),
  difficulty INTEGER CHECK(difficulty IS NULL OR difficulty BETWEEN 1 AND 3),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','closed')),
  shuffle INTEGER NOT NULL DEFAULT 1,
  created_by INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER
);
CREATE INDEX ix_tests_grade ON tests(grade, status);

-- Testga admin biriktirgan savollar. Test faqat shu savollardan tuziladi.
CREATE TABLE test_questions(
  test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  pos INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(test_id, question_id)
);

CREATE TABLE test_attempts(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id INTEGER REFERENCES tests(id) ON DELETE SET NULL,
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  grade INTEGER NOT NULL,
  mode TEXT NOT NULL DEFAULT 'test' CHECK(mode IN ('test','topic','quick','mistakes')),
  title TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  deadline_at INTEGER NOT NULL,
  finished_at INTEGER,
  total INTEGER NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  wrong INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  percent REAL,
  score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0,
  mark INTEGER,
  duration_sec INTEGER
);
CREATE INDEX ix_att_user ON test_attempts(user_id, finished_at);
CREATE INDEX ix_att_finished ON test_attempts(finished_at);
CREATE INDEX ix_att_test ON test_attempts(test_id);

CREATE TABLE attempt_answers(
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
  question_id INTEGER REFERENCES questions(id) ON DELETE SET NULL,
  topic_id INTEGER,
  pos INTEGER NOT NULL,
  snapshot TEXT NOT NULL,            -- savolning test boshlangandagi nusxasi (keyin tahrirlansa ham tahlil buzilmaydi)
  view TEXT NOT NULL,                -- aralashtirish kaliti (faqat serverda)
  answer TEXT,
  is_correct INTEGER,
  answered_at INTEGER,
  UNIQUE(attempt_id, pos)
);
CREATE INDEX ix_aa_question ON attempt_answers(question_id);
CREATE INDEX ix_aa_topic ON attempt_answers(topic_id);

CREATE TABLE xp_log(
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref_id INTEGER,
  day TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX ix_xp_user_day ON xp_log(user_id, day);
CREATE INDEX ix_xp_day ON xp_log(day);

CREATE TABLE achievements(
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE user_achievements(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code TEXT NOT NULL REFERENCES achievements(code) ON DELETE CASCADE,
  earned_at INTEGER NOT NULL,
  PRIMARY KEY(user_id, code)
);

CREATE TABLE daily_challenges(
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  grade INTEGER NOT NULL REFERENCES classes(id),
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  set_by INTEGER,
  UNIQUE(day, grade)
);

CREATE TABLE daily_answers(
  id INTEGER PRIMARY KEY,
  challenge_id INTEGER NOT NULL REFERENCES daily_challenges(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answer TEXT,
  is_correct INTEGER NOT NULL,
  answered_at INTEGER NOT NULL,
  UNIQUE(challenge_id, user_id)
);

CREATE TABLE notifications(
  id INTEGER PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,  -- NULL: hammaga yoki sinfga
  grade INTEGER,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX ix_notif_user ON notifications(user_id, id);

CREATE TABLE settings(
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE telegram_groups(
  chat_id INTEGER PRIMARY KEY,
  title TEXT,
  type TEXT,
  bot_status TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE audit_logs(
  id INTEGER PRIMARY KEY,
  actor_tg_id INTEGER,
  action TEXT NOT NULL,
  target TEXT,
  details TEXT,
  ip TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX ix_audit_time ON audit_logs(created_at);

INSERT INTO classes(id, name, title, color, sort) VALUES
  (1, '1-SINF', 'Kichik kashfiyotchilar', '#22c55e', 1),
  (2, '2-SINF', 'Raqamlar sehrgarlari', '#3b82f6', 2),
  (3, '3-SINF', 'Zukko hisobchilar', '#8b5cf6', 3),
  (4, '4-SINF', 'Prezident maktabi nomzodlari', '#f59e0b', 4);

INSERT INTO subjects(id, code, name) VALUES (1, 'math', 'Matematika');
