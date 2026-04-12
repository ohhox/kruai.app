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

-- ตาราง users (auth_id references auth.users จาก GoTrue)
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id     UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

  -- input จากครู
  subject              TEXT NOT NULL,
  grade                TEXT NOT NULL,
  unit                 TEXT NOT NULL,

  -- agent session
  agent_session_id     TEXT,

  -- output URLs (null จนกว่าจะ done)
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

-- Trigger: auto-create public.users เมื่อมี auth user ใหม่ (Google OAuth)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (auth_id, email, name, plan, quota_used, quota_reset)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name'
    ),
    'free',
    0,
    (date_trunc('month', now()) + interval '1 month')::date
  )
  ON CONFLICT (auth_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Storage bucket (run via Supabase dashboard หรือ API)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('generated-files', 'generated-files', false);
