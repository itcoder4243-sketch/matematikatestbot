-- Telegram guruh/kanaldagi quizlar: holati (server qayta ishga tushsa davom etadi) va natijalari
CREATE TABLE quiz_runs(
  id INTEGER PRIMARY KEY,
  chat_id INTEGER NOT NULL,
  chat_title TEXT,
  channel INTEGER NOT NULL DEFAULT 0,
  test_id INTEGER REFERENCES tests(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  sec INTEGER NOT NULL,
  total INTEGER NOT NULL,
  idx INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL,                -- JSON: savollar, so'rovnomalar, ballar
  status TEXT NOT NULL DEFAULT 'running' CHECK(status IN ('running','done','stopped','failed')),
  started_by INTEGER,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  participants INTEGER NOT NULL DEFAULT 0,
  result_text TEXT
);
CREATE UNIQUE INDEX ux_quiz_running ON quiz_runs(chat_id) WHERE status='running';
CREATE INDEX ix_quiz_started ON quiz_runs(started_at);
