import { supabase, type User } from "./supabase";
import { cookies } from "next/headers";

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
  }
}

/**
 * ตรวจ access token จาก cookie → verify กับ GoTrue → ดึง user จาก public.users
 */
export async function requireAuth(): Promise<User> {
  const cookieStore = await cookies();
  const token = cookieStore.get("sb-access-token")?.value;

  if (!token) {
    throw new AuthError("กรุณาเข้าสู่ระบบ", 401);
  }

  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !authUser) {
    throw new AuthError("กรุณาเข้าสู่ระบบ", 401);
  }

  const { data: user, error: dbErr } = await supabase
    .from("users")
    .select("*")
    .eq("auth_id", authUser.id)
    .single();

  if (dbErr || !user) {
    throw new AuthError("ไม่พบบัญชีผู้ใช้", 401);
  }

  return user as User;
}

/**
 * วันแรกของเดือนหน้า (สำหรับ lazy quota reset)
 */
export function firstDayOfNextMonth(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return next.toISOString().split("T")[0];
}

/**
 * ตรวจโควต้า free plan (5 ชุด/เดือน)
 * ทำ lazy reset ถ้าข้ามเดือนแล้ว
 */
export async function checkQuota(user: User): Promise<void> {
  if (user.plan !== "free") return; // pro/school ไม่จำกัด

  const now = new Date();
  const resetDate = user.quota_reset ? new Date(user.quota_reset) : null;

  if (!resetDate || resetDate < now) {
    // lazy reset
    await supabase
      .from("users")
      .update({
        quota_used: 0,
        quota_reset: firstDayOfNextMonth(),
      })
      .eq("id", user.id);
    user.quota_used = 0;
  }

  if (user.quota_used >= 5) {
    throw new AuthError(
      "ถึงโควต้าแล้ว (5 ชุด/เดือน) กรุณาอัปเกรดเป็น Pro",
      429
    );
  }
}

/**
 * ตรวจว่าไม่มี job กำลังทำอยู่ (1 job ต่อครั้ง)
 */
export async function checkNoActiveJob(user: User): Promise<void> {
  const { data: activeJob } = await supabase
    .from("jobs")
    .select("id")
    .eq("user_id", user.id)
    .in("status", ["queued", "processing"])
    .limit(1)
    .single();

  if (activeJob) {
    throw new AuthError("มีงานกำลังสร้างอยู่แล้ว กรุณารอให้เสร็จก่อน", 429);
  }
}
