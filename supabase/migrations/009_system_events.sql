-- system_events: เก็บ error/alert events สำหรับ monitoring
CREATE TABLE public.system_events (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  type        TEXT NOT NULL CONSTRAINT system_events_type_check
              CHECK (type IN ('pipeline_error', 'job_stuck', 'stripe_error', 'api_error')),
  severity    TEXT NOT NULL DEFAULT 'warning' CONSTRAINT system_events_severity_check
              CHECK (severity IN ('critical', 'warning', 'info')),
  message     TEXT NOT NULL,
  metadata    JSONB DEFAULT '{}',
  resolved    BOOLEAN NOT NULL DEFAULT false,
  resolved_at TIMESTAMPTZ
);

-- Index สำหรับ admin query: filter by type, severity, resolved + sort by created_at
CREATE INDEX idx_system_events_created ON public.system_events (created_at DESC);
CREATE INDEX idx_system_events_type ON public.system_events (type);
CREATE INDEX idx_system_events_unresolved ON public.system_events (resolved) WHERE resolved = false;

-- เฉพาะ service_role เข้าถึงได้
GRANT SELECT, INSERT, UPDATE ON public.system_events TO service_role;
