-- ตาราง templates สำหรับ custom template โรงเรียน
CREATE TABLE templates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID REFERENCES schools(id) NOT NULL,
  uploaded_by  UUID REFERENCES users(id) NOT NULL,
  name        TEXT NOT NULL,
  description TEXT,
  file_url    TEXT NOT NULL,
  type        TEXT DEFAULT 'lesson_plan'
              CHECK (type IN ('lesson_plan', 'worksheet', 'quiz')),
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_templates_school_id ON templates(school_id);
