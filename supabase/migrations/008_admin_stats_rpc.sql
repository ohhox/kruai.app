-- RPC function: รวม 10 dashboard queries เป็น 1 call
-- ใช้ subquery COUNT แทน 10 round trips ผ่าน Kong

CREATE OR REPLACE FUNCTION get_admin_stats(since timestamptz)
RETURNS json
LANGUAGE sql
STABLE
AS $$
  SELECT json_build_object(
    'total_users',   (SELECT count(*) FROM public.users),
    'pro_users',     (SELECT count(*) FROM public.users WHERE plan = 'pro'),
    'school_users',  (SELECT count(*) FROM public.users WHERE plan = 'school'),
    'new_users',     (SELECT count(*) FROM public.users WHERE created_at >= since),
    'total_jobs',    (SELECT count(*) FROM public.jobs),
    'done_jobs',     (SELECT count(*) FROM public.jobs WHERE status = 'done'),
    'failed_jobs',   (SELECT count(*) FROM public.jobs WHERE status = 'failed'),
    'active_jobs',   (SELECT count(*) FROM public.jobs WHERE status IN ('queued', 'processing')),
    'total_content', (SELECT count(*) FROM public.content),
    'subscribers',   (SELECT count(*) FROM public.users WHERE stripe_subscription_id IS NOT NULL)
  );
$$;

-- เฉพาะ service_role เท่านั้น (admin page เรียกผ่าน service_role key อยู่แล้ว)
GRANT EXECUTE ON FUNCTION get_admin_stats(timestamptz) TO service_role;
