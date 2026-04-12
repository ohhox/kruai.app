-- ตาราง content (Content Library)
CREATE TABLE content (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT NOT NULL,
  description   TEXT,
  subject       TEXT NOT NULL,
  grade         TEXT NOT NULL,
  type          TEXT NOT NULL
                CHECK (type IN ('worksheet', 'quiz', 'slide', 'infographic')),
  tier          TEXT DEFAULT 'free'
                CHECK (tier IN ('free', 'pro')),
  source        TEXT DEFAULT 'ai'
                CHECK (source IN ('ai', 'ck12', 'teacher')),
  file_url      TEXT NOT NULL,
  thumbnail_url TEXT,
  downloads     INT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- Indexes สำหรับ filter
CREATE INDEX idx_content_subject ON content(subject);
CREATE INDEX idx_content_grade ON content(grade);
CREATE INDEX idx_content_type ON content(type);
CREATE INDEX idx_content_tier ON content(tier);
