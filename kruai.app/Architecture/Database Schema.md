# Database Schema

ใช้ [[Supabase]] PostgreSQL

---

## ตาราง users

```sql
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id    TEXT UNIQUE NOT NULL,       -- Clerk user ID
  email       TEXT UNIQUE NOT NULL,
  name        TEXT,
  plan        TEXT DEFAULT 'free'         -- 'free' | 'pro' | 'school'
              CHECK (plan IN ('free', 'pro', 'school')),
  school_id   UUID REFERENCES schools(id) -- null ถ้าไม่ใช่แผน school
  quota_used  INT DEFAULT 0,              -- จำนวนชุดที่สร้างในเดือนนี้
  quota_reset DATE,                       -- วันที่ reset quota (วันแรกของเดือน)
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);
```

---

## ตาราง schools

```sql
CREATE TABLE schools (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  stripe_sub_id TEXT,                  -- Stripe subscription ID
  plan_status   TEXT DEFAULT 'active'  -- 'active' | 'cancelled' | 'past_due'
  created_at    TIMESTAMPTZ DEFAULT now()
);
```

---

## ตาราง jobs

```sql
CREATE TABLE jobs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) NOT NULL,
  status       TEXT DEFAULT 'queued'
               CHECK (status IN ('queued', 'processing', 'done', 'failed')),

  -- input จากครู
  subject      TEXT NOT NULL,           -- วิชา
  grade        TEXT NOT NULL,           -- ระดับชั้น
  unit         TEXT NOT NULL,           -- หน่วยการเรียนรู้

  -- agent session
  agent_session_id TEXT,               -- Claude Managed Agent session ID

  -- output URLs (null จนกว่าจะ done)
  file_docx    TEXT,                   -- Supabase Storage URL
  file_pptx    TEXT,
  file_pdf_worksheet  TEXT,
  file_pdf_quiz       TEXT,
  file_png_infographic TEXT,

  error        TEXT,                   -- error message ถ้า failed
  created_at   TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);
```

---

## ตาราง content (Content Library)

```sql
CREATE TABLE content (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  description  TEXT,
  subject      TEXT NOT NULL,          -- วิชา
  grade        TEXT NOT NULL,          -- ระดับชั้น
  type         TEXT NOT NULL           -- 'worksheet' | 'quiz' | 'slide' | 'infographic'
               CHECK (type IN ('worksheet', 'quiz', 'slide', 'infographic')),
  tier         TEXT DEFAULT 'free'     -- 'free' | 'pro'
               CHECK (tier IN ('free', 'pro')),
  source       TEXT DEFAULT 'ai'       -- 'ai' | 'ck12' | 'teacher'
               CHECK (source IN ('ai', 'ck12', 'teacher')),
  file_url     TEXT NOT NULL,
  thumbnail_url TEXT,
  downloads    INT DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

---

## Indexes ที่ควรมี

```sql
-- jobs: ค้นหาตาม user + status บ่อย
CREATE INDEX idx_jobs_user_id ON jobs(user_id);
CREATE INDEX idx_jobs_status ON jobs(status);

-- content: filter ตาม subject, grade, type, tier
CREATE INDEX idx_content_subject ON content(subject);
CREATE INDEX idx_content_grade ON content(grade);
CREATE INDEX idx_content_type ON content(type);
CREATE INDEX idx_content_tier ON content(tier);
```

---

## Vector Store (pgvector)

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE curriculum_chunks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject     TEXT NOT NULL,
  grade       TEXT NOT NULL,
  content     TEXT NOT NULL,           -- เนื้อหาตัวชี้วัด
  embedding   VECTOR(1536),            -- OpenAI/Claude embedding
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX ON curriculum_chunks
  USING ivfflat (embedding vector_cosine_ops);
```

---

## Links
- [[System Overview]]
- [[Supabase]]
- [[Business Logic]]
