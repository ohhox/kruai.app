import { createClient } from "@supabase/supabase-js";

// Admin client (service role, bypasses RLS)
// ใช้ fallback ตอน build เพื่อไม่ให้ createClient throw เมื่อไม่มี env vars
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://placeholder.local",
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? "placeholder"
);

// Types matching our DB schema
export interface User {
  id: string;
  auth_id: string; // references auth.users(id)
  email: string;
  name: string | null;
  plan: "free" | "pro" | "school";
  role: "user" | "admin";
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
  status: "queued" | "processing" | "done" | "partial" | "failed";
  subject: string;
  grade: string;
  unit: string;
  agent_session_id: string | null;
  raw_content_json: Record<string, unknown> | null;
  raw_media_json: Record<string, unknown> | null;
  file_docx: string | null;
  file_pptx: string | null;
  file_pdf_worksheet: string | null;
  file_pdf_quiz: string | null;
  file_png_infographic: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}
