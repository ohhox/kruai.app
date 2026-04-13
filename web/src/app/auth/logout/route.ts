import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { authLimiter, checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Rate limit — ป้องกัน brute force
  const { response: rateLimited } = await checkRateLimit(
    authLimiter, 10, request, "คำขอมากเกินไป กรุณารอ {retryAfter}"
  );
  if (rateLimited) return rateLimited;
  const { origin } = new URL(request.url);
  const cookieStore = await cookies();
  const token = cookieStore.get("sb-access-token")?.value;

  // Revoke session ฝั่ง GoTrue (ทำให้ token ใช้ไม่ได้ทันที)
  if (token) {
    try {
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) {
        await supabase.auth.admin.signOut(user.id);
      }
    } catch {
      // ล้ม cookie อยู่ดีแม้ revoke ไม่สำเร็จ
    }
  }

  // Clear auth cookies
  cookieStore.set("sb-access-token", "", { path: "/", maxAge: 0 });
  cookieStore.set("sb-refresh-token", "", { path: "/", maxAge: 0 });

  return NextResponse.redirect(`${origin}/`);
}
