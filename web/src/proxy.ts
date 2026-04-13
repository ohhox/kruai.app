import { NextResponse, type NextRequest } from "next/server";
import { isTokenValid } from "@/lib/jwt";
import { generalLimiter, getRateLimitKey } from "@/lib/rate-limit";
import type { RateLimiterRes } from "rate-limiter-flexible";

// proxy.ts (Next.js 16) — รันใน Node.js runtime (ไม่ใช่ Edge)
// เช็คแค่ exp claim (ไม่ verify signature) เพื่อ redirect token หมดอายุ/malformed
// Signature verification ทำใน requireAuth() → supabase.auth.getUser() ที่ API routes + RSC
// Trade-off: token ปลอมที่มี exp ถูกต้องจะผ่าน proxy ได้ แต่ถูก reject ที่ data layer
const protectedPaths = ["/dashboard", "/generate", "/jobs", "/templates", "/admin"];

// Routes ที่มี rate limiter เฉพาะแล้ว หรือไม่ควร rate limit — ไม่ต้องใช้ general limiter ซ้อน
const skipGeneralRateLimit = [
  "/api/generate",         // มี generateLimiter เฉพาะ
  "/api/stripe/checkout",  // มี stripeLimiter เฉพาะ
  "/api/webhooks/",        // Stripe webhook — signature-verified, ห้าม rate limit
  "/api/admin/",           // Admin routes — authenticated + role-checked แล้ว
  "/auth/logout",          // มี authLimiter เฉพาะ
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip auth check for callback — tokens arrive via URL hash
  if (pathname === "/auth/callback") {
    return NextResponse.next();
  }

  // General rate limit สำหรับ API routes (ยกเว้น routes ที่มี limiter เฉพาะ)
  const isApi = pathname.startsWith("/api/") || pathname.startsWith("/auth/");
  const shouldSkip = skipGeneralRateLimit.some((p) => pathname.startsWith(p));

  if (isApi && !shouldSkip) {
    const key = getRateLimitKey(request);
    try {
      await generalLimiter.consume(key);
    } catch (rlErr) {
      const res = rlErr as RateLimiterRes;
      const retryAfter = Math.ceil(res.msBeforeNext / 1000);
      return NextResponse.json(
        { error: "คำขอมากเกินไป กรุณารอสักครู่" },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": "60",
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(
              Math.ceil(Date.now() / 1000) + retryAfter
            ),
          },
        }
      );
    }
  }

  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));

  if (isProtected) {
    const token = request.cookies.get("sb-access-token")?.value;
    if (!token || !isTokenValid(token)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
