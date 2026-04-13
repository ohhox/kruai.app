import { RateLimiterMemory, RateLimiterRes } from "rate-limiter-flexible";
import { NextResponse } from "next/server";
import { sendAlert } from "./alerts";

// ── Limiters ──

// /api/generate — แพงสุด (Claude API cost)
export const generateLimiterPerMin = new RateLimiterMemory({
  keyPrefix: "gen_min",
  points: 5,
  duration: 60,
});
export const generateLimiterPerHour = new RateLimiterMemory({
  keyPrefix: "gen_hr",
  points: 20,
  duration: 3600,
});

// /api/auth/* — ป้องกัน brute force
export const authLimiter = new RateLimiterMemory({
  keyPrefix: "auth",
  points: 10,
  duration: 60,
});

// /api/stripe/* — ป้องกัน payment spam
export const stripeLimiter = new RateLimiterMemory({
  keyPrefix: "stripe",
  points: 20,
  duration: 60,
});

// General — ทุก API route อื่น
export const generalLimiter = new RateLimiterMemory({
  keyPrefix: "general",
  points: 60,
  duration: 60,
});

// ── Helpers ──

/**
 * ดึง key สำหรับ rate limit
 * - Authenticated user → user ID (ยุติธรรมกว่า เพราะ shared IP เช่น โรงเรียน)
 * - Unauthenticated → IP จาก x-forwarded-for (อยู่หลัง Caddy proxy)
 *
 * ใช้ rightmost IP จาก x-forwarded-for เพราะเป็น IP ที่ trusted proxy (Caddy) เพิ่ม
 * leftmost อาจถูก spoof โดย client ได้
 */
export function getRateLimitKey(req: Request, userId?: string): string {
  if (userId) return `user_${userId}`;
  const forwarded = req.headers.get("x-forwarded-for");
  const parts = forwarded?.split(",");
  const ip = parts?.[parts.length - 1]?.trim() || "unknown";
  return `ip_${ip}`;
}

/**
 * สร้าง 429 response พร้อม rate limit headers
 */
function rateLimitResponse(
  res: RateLimiterRes,
  limit: number,
  message: string
): NextResponse {
  const retryAfter = Math.ceil(res.msBeforeNext / 1000);
  const body = message.includes("{retryAfter}")
    ? message.replace("{retryAfter}", `${retryAfter} วินาที`)
    : message;

  return NextResponse.json(
    { error: body },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(
          Math.ceil(Date.now() / 1000) + retryAfter
        ),
      },
    }
  );
}

/**
 * เพิ่ม rate limit headers ให้ response ที่ผ่าน
 */
export function addRateLimitHeaders(
  response: NextResponse,
  res: RateLimiterRes,
  limit: number
): NextResponse {
  response.headers.set("X-RateLimit-Limit", String(limit));
  response.headers.set(
    "X-RateLimit-Remaining",
    String(res.remainingPoints)
  );
  response.headers.set(
    "X-RateLimit-Reset",
    String(Math.ceil(Date.now() / 1000 + res.msBeforeNext / 1000))
  );
  return response;
}

// ── Rate limit checkers ──

/**
 * Check /api/generate rate limits (per-min + per-hour)
 * Returns 429 NextResponse if exceeded, null if OK
 */
export async function checkGenerateRateLimit(
  req: Request,
  userId?: string
): Promise<{ response: NextResponse | null; minRes?: RateLimiterRes; hourRes?: RateLimiterRes }> {
  const key = getRateLimitKey(req, userId);

  try {
    const minRes = await generateLimiterPerMin.consume(key);
    try {
      const hourRes = await generateLimiterPerHour.consume(key);
      return { response: null, minRes, hourRes };
    } catch (hourErr) {
      // คืน per-minute token เพราะ hourly limit เกิน (ไม่งั้น user เสีย token ฟรี)
      await generateLimiterPerMin.reward(key);
      const res = hourErr as RateLimiterRes;
      sendAlert({
        type: "api_error",
        severity: "warning",
        message: `Rate limit exceeded on /api/generate (hourly): ${key}`,
        metadata: { key, window: "hour" },
      });
      return {
        response: rateLimitResponse(
          res,
          20,
          "คำขอสร้างสื่อมากเกินไป กรุณารอ {retryAfter}"
        ),
      };
    }
  } catch (minErr) {
    const res = minErr as RateLimiterRes;
    sendAlert({
      type: "api_error",
      severity: "warning",
      message: `Rate limit exceeded on /api/generate (per-min): ${key}`,
      metadata: { key, window: "minute" },
    });
    return {
      response: rateLimitResponse(
        res,
        5,
        "คำขอสร้างสื่อมากเกินไป กรุณารอ {retryAfter}"
      ),
    };
  }
}

/**
 * Check a single limiter — generic helper for auth, stripe, general
 * Returns 429 NextResponse if exceeded, null if OK
 */
export async function checkRateLimit(
  limiter: RateLimiterMemory,
  limit: number,
  req: Request,
  message: string,
  userId?: string
): Promise<{ response: NextResponse | null; res?: RateLimiterRes }> {
  const key = getRateLimitKey(req, userId);
  try {
    const res = await limiter.consume(key);
    return { response: null, res };
  } catch (err) {
    return {
      response: rateLimitResponse(err as RateLimiterRes, limit, message),
    };
  }
}
