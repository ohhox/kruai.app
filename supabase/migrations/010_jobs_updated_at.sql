-- เพิ่ม updated_at + fix CHECK constraint ให้รองรับ partial status
-- จำเป็นสำหรับ stale job detection (หา jobs ที่ status=processing นานเกินไป)

-- 1. เพิ่ม updated_at column
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 2. Trigger auto-update updated_at ทุกครั้งที่ UPDATE row
CREATE OR REPLACE FUNCTION update_jobs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_jobs_updated_at();

-- 3. Fix CHECK constraint — เพิ่ม 'partial' status
ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_status_check;
ALTER TABLE jobs ADD CONSTRAINT jobs_status_check
  CHECK (status IN ('queued', 'processing', 'done', 'partial', 'failed'));
