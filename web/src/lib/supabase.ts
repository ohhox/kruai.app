import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

// Admin client (service role, bypasses RLS) — สำหรับ API routes
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Auth client — อ่าน session จาก cookies (สำหรับ requireAuth)
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components ไม่สามารถ set cookies ได้ — ไม่เป็นไร
          }
        },
      },
    }
  );
}

// Types matching our DB schema
export interface User {
  id: string;
  auth_id: string; // references auth.users(id)
  email: string;
  name: string | null;
  plan: "free" | "pro" | "school";
  school_id: string | null;
  quota_used: number;
  quota_reset: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Content {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  grade: string;
  type: "worksheet" | "quiz" | "slide" | "infographic";
  tier: "free" | "pro";
  source: "ai" | "ck12" | "teacher";
  file_url: string;
  thumbnail_url: string | null;
  downloads: number;
  created_at: string;
}

export interface Template {
  id: string;
  school_id: string;
  uploaded_by: string;
  name: string;
  description: string | null;
  file_url: string;
  type: "lesson_plan" | "worksheet" | "quiz";
  created_at: string;
}

export interface Job {
  id: string;
  user_id: string;
  status: "queued" | "processing" | "done" | "failed";
  subject: string;
  grade: string;
  unit: string;
  agent_session_id: string | null;
  file_docx: string | null;
  file_pptx: string | null;
  file_pdf_worksheet: string | null;
  file_pdf_quiz: string | null;
  file_png_infographic: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}
