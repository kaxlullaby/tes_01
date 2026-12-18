-- Skema TracerAlumni (SQLite). 8 tabel dengan relasi berkunci asing.
-- Asumsi: "periode survei" dan "kuesioner" digabung pada tabel `surveys`;
-- satu kuesioner = satu periode (tanggal mulai-selesai). Aturan "satu respons
-- per alumni per periode" dijaga oleh UNIQUE (survey_id, alumni_id) pada responses.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('prodi','alumni')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cohorts (            -- Modul 1: Angkatan
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  note TEXT,
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS alumni (             -- profil alumni, terhubung ke akun dan angkatan
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  cohort_id INTEGER NOT NULL REFERENCES cohorts(id),
  nim TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  graduation_date TEXT NOT NULL,                -- YYYY-MM-DD
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS surveys (            -- Modul 2: Kuesioner + periode survei
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  start_date TEXT NOT NULL,                     -- YYYY-MM-DD
  end_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','closed','archived')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('scale','choice','text')),
  options TEXT,                                 -- JSON array untuk tipe choice
  required INTEGER NOT NULL DEFAULT 1 CHECK (required IN (0,1)),
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invitations (        -- Modul 5: Undangan survei (internal)
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  survey_id INTEGER NOT NULL REFERENCES surveys(id),
  alumni_id INTEGER NOT NULL REFERENCES alumni(id),
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (survey_id, alumni_id)
);

CREATE TABLE IF NOT EXISTS responses (          -- Modul 3: Respons
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  survey_id INTEGER NOT NULL REFERENCES surveys(id),
  alumni_id INTEGER NOT NULL REFERENCES alumni(id),
  employment_status TEXT NOT NULL CHECK (employment_status IN ('bekerja','wirausaha','studi_lanjut','mencari_kerja')),
  employer TEXT,
  job_start_date TEXT,                          -- tanggal pekerjaan pertama (YYYY-MM-DD), boleh kosong
  submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (survey_id, alumni_id)                 -- cegah dua respons pada periode yang sama
);

CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  response_id INTEGER NOT NULL REFERENCES responses(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  value TEXT NOT NULL,
  UNIQUE (response_id, question_id)
);

CREATE TABLE IF NOT EXISTS revoked_tokens (     -- logout: token yang dicabut
  jti TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_alumni_cohort ON alumni(cohort_id);
CREATE INDEX IF NOT EXISTS idx_resp_survey ON responses(survey_id);
CREATE INDEX IF NOT EXISTS idx_inv_alumni ON invitations(alumni_id);
CREATE INDEX IF NOT EXISTS idx_q_survey ON questions(survey_id);
