-- KruAI Initial Schema (Supabase Auth)

-- ตาราง schools
CREATE TABLE schools (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  stripe_sub_id TEXT,
  plan_status   TEXT DEFAULT 'active'
                CHECK (plan_status IN ('active', 'cancelled', 'past_due')),
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- ตาราง users
-- auth_id = UUID จาก auth.users (GoTrue) — ไม่ใช้ FK constraint เพราะ auth schema สร้างทีหลัง
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id     UUID UNIQUE NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  name        TEXT,
  plan        TEXT DEFAULT 'free'
              CHECK (plan IN ('free', 'pro', 'school')),
  school_id   UUID REFERENCES schools(id),
  quota_used  INT DEFAULT 0,
  quota_reset DATE,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- ตาราง jobs
CREATE TABLE jobs (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID REFERENCES users(id) NOT NULL,
  status               TEXT DEFAULT 'queued'
                       CHECK (status IN ('queued', 'processing', 'done', 'failed')),
  subject              TEXT NOT NULL,
  grade                TEXT NOT NULL,
  unit                 TEXT NOT NULL,
  agent_session_id     TEXT,
  file_docx            TEXT,
  file_pptx            TEXT,
  file_pdf_worksheet   TEXT,
  file_pdf_quiz        TEXT,
  file_png_infographic TEXT,
  error                TEXT,
  created_at           TIMESTAMPTZ DEFAULT now(),
  completed_at         TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_jobs_user_id ON jobs(user_id);
CREATE INDEX idx_jobs_status ON jobs(status);
