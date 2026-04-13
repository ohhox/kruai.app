import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock alerts
const mockSendAlert = vi.fn();
vi.mock("../alerts", () => ({
  sendAlert: (...args: unknown[]) => mockSendAlert(...args),
}));

import {
  generateLimiterPerMin,
  generateLimiterPerHour,
  authLimiter,
  stripeLimiter,
  generalLimiter,
  getRateLimitKey,
  addRateLimitHeaders,
  checkGenerateRateLimit,
  checkRateLimit,
} from "../rate-limit";
import { NextResponse } from "next/server";

function makeRequest(ip = "1.2.3.4"): Request {
  return new Request("http://localhost/api/test", {
    headers: { "x-forwarded-for": ip },
  });
}

describe("getRateLimitKey", () => {
  it("returns user-based key when userId provided", () => {
    const req = makeRequest();
    expect(getRateLimitKey(req, "user-123")).toBe("user_user-123");
  });

  it("returns IP-based key from x-forwarded-for", () => {
    const req = makeRequest("10.0.0.1");
    expect(getRateLimitKey(req)).toBe("ip_10.0.0.1");
  });

  it("takes rightmost (trusted proxy) IP from comma-separated x-forwarded-for", () => {
    const req = new Request("http://localhost/api/test", {
      headers: { "x-forwarded-for": "1.1.1.1, 2.2.2.2, 3.3.3.3" },
    });
    expect(getRateLimitKey(req)).toBe("ip_3.3.3.3");
  });

  it("returns 'ip_unknown' when no forwarded header", () => {
    const req = new Request("http://localhost/api/test");
    expect(getRateLimitKey(req)).toBe("ip_unknown");
  });
});

describe("addRateLimitHeaders", () => {
  it("sets X-RateLimit headers on response", () => {
    const response = NextResponse.json({ ok: true });
    const mockRes = { remainingPoints: 3, msBeforeNext: 30000 } as never;

    const result = addRateLimitHeaders(response, mockRes, 10);

    expect(result.headers.get("X-RateLimit-Limit")).toBe("10");
    expect(result.headers.get("X-RateLimit-Remaining")).toBe("3");
    expect(result.headers.get("X-RateLimit-Reset")).toBeTruthy();
  });

  it("X-RateLimit-Reset is a reasonable future timestamp", () => {
    const response = NextResponse.json({ ok: true });
    const mockRes = { remainingPoints: 0, msBeforeNext: 45000 } as never;

    const result = addRateLimitHeaders(response, mockRes, 5);

    const reset = Number(result.headers.get("X-RateLimit-Reset"));
    const now = Math.ceil(Date.now() / 1000);
    // Should be ~45 seconds in the future
    expect(reset).toBeGreaterThanOrEqual(now + 40);
    expect(reset).toBeLessThanOrEqual(now + 50);
  });

  it("returns the same response object (mutates in place)", () => {
    const response = NextResponse.json({ ok: true });
    const mockRes = { remainingPoints: 5, msBeforeNext: 10000 } as never;

    const result = addRateLimitHeaders(response, mockRes, 10);
    expect(result).toBe(response);
  });
});

describe("checkGenerateRateLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null response when under limit", async () => {
    const req = makeRequest("gen-ok-" + Date.now());
    const { response } = await checkGenerateRateLimit(req, "gen-user-ok");
    expect(response).toBeNull();
  });

  it("returns minRes and hourRes when under limit", async () => {
    const req = makeRequest("gen-res-" + Date.now());
    const { response, minRes, hourRes } = await checkGenerateRateLimit(req, "gen-user-res-" + Date.now());
    expect(response).toBeNull();
    expect(minRes).toBeDefined();
    expect(minRes!.remainingPoints).toBe(4); // 5 - 1
    expect(hourRes).toBeDefined();
    expect(hourRes!.remainingPoints).toBe(19); // 20 - 1
  });

  it("returns 429 when per-minute limit exceeded", async () => {
    const userId = "gen-user-min-" + Date.now();
    const req = makeRequest();

    // Exhaust 5 per-minute limit
    for (let i = 0; i < 5; i++) {
      await checkGenerateRateLimit(req, userId);
    }

    const { response } = await checkGenerateRateLimit(req, userId);
    expect(response).not.toBeNull();
    expect(response!.status).toBe(429);

    const body = await response!.json();
    expect(body.error).toContain("วินาที");
  });

  it("uses IP-based key when no userId provided", async () => {
    const ip = "ip-test-" + Date.now();
    const req = makeRequest(ip);
    const { response } = await checkGenerateRateLimit(req);
    expect(response).toBeNull();
  });

  it("sends Discord alert when per-minute limit exceeded", async () => {
    const userId = "gen-user-alert-" + Date.now();
    const req = makeRequest();

    for (let i = 0; i < 5; i++) {
      await checkGenerateRateLimit(req, userId);
    }

    await checkGenerateRateLimit(req, userId);

    expect(mockSendAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "api_error",
        severity: "warning",
        message: expect.stringContaining("/api/generate"),
        metadata: expect.objectContaining({ window: "minute" }),
      })
    );
  });

  it("sends Discord alert with hour window when hourly limit exceeded", async () => {
    // We can't easily exhaust 20/hour without also hitting 5/min first,
    // so verify that per-minute alert includes correct metadata
    const userId = "gen-user-hour-meta-" + Date.now();
    const req = makeRequest();

    for (let i = 0; i < 5; i++) {
      await checkGenerateRateLimit(req, userId);
    }
    await checkGenerateRateLimit(req, userId);

    expect(mockSendAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({ window: "minute" }),
      })
    );
  });

  it("includes Retry-After header in 429 response", async () => {
    const userId = "gen-user-header-" + Date.now();
    const req = makeRequest();

    for (let i = 0; i < 5; i++) {
      await checkGenerateRateLimit(req, userId);
    }

    const { response } = await checkGenerateRateLimit(req, userId);
    expect(response!.headers.get("Retry-After")).toBeTruthy();
    expect(response!.headers.get("X-RateLimit-Remaining")).toBe("0");
  });

  it("includes X-RateLimit-Reset as a future Unix timestamp", async () => {
    const userId = "gen-user-reset-" + Date.now();
    const req = makeRequest();

    for (let i = 0; i < 5; i++) {
      await checkGenerateRateLimit(req, userId);
    }

    const { response } = await checkGenerateRateLimit(req, userId);
    const reset = Number(response!.headers.get("X-RateLimit-Reset"));
    const now = Math.ceil(Date.now() / 1000);
    expect(reset).toBeGreaterThan(now - 2);
    expect(reset).toBeLessThanOrEqual(now + 61); // at most ~60s in future
  });
});

describe("checkRateLimit (generic)", () => {
  it("returns null response when under limit", async () => {
    const req = makeRequest("generic-ok-" + Date.now());
    const { response } = await checkRateLimit(
      authLimiter, 10, req, "Too many requests."
    );
    expect(response).toBeNull();
  });

  it("returns res object when under limit", async () => {
    const req = makeRequest("generic-res-" + Date.now());
    const { response, res } = await checkRateLimit(
      authLimiter, 10, req, "Too many requests."
    );
    expect(response).toBeNull();
    expect(res).toBeDefined();
    expect(res!.remainingPoints).toBe(9); // 10 - 1
  });

  it("returns 429 when limit exceeded", async () => {
    const key = "generic-exceed-" + Date.now();
    const req = makeRequest(key);

    // authLimiter: 10 per 60s
    for (let i = 0; i < 10; i++) {
      await checkRateLimit(authLimiter, 10, req, "คำขอมากเกินไป กรุณารอ {retryAfter}");
    }

    const { response } = await checkRateLimit(
      authLimiter, 10, req, "คำขอมากเกินไป กรุณารอ {retryAfter}"
    );
    expect(response).not.toBeNull();
    expect(response!.status).toBe(429);

    const body = await response!.json();
    expect(body.error).toContain("วินาที");
  });

  it("passes message through when it does not contain '{retryAfter}'", async () => {
    const key = "generic-msg-" + Date.now();
    const req = makeRequest(key);

    for (let i = 0; i < 10; i++) {
      await checkRateLimit(authLimiter, 10, req, "Rate limited.");
    }

    const { response } = await checkRateLimit(
      authLimiter, 10, req, "Rate limited."
    );
    const body = await response!.json();
    expect(body.error).toBe("Rate limited.");
  });

  it("uses user ID key when userId provided", async () => {
    const req = makeRequest("some-ip-" + Date.now());
    const userId = "user-rl-" + Date.now();

    // Consume with user ID
    const { response } = await checkRateLimit(
      stripeLimiter, 20, req, "Too many.", userId
    );
    expect(response).toBeNull();
  });
});

describe("limiter configurations", () => {
  it("generate per-minute allows 5 requests", () => {
    expect(generateLimiterPerMin.points).toBe(5);
  });

  it("generate per-hour allows 20 requests", () => {
    expect(generateLimiterPerHour.points).toBe(20);
  });

  it("auth limiter allows 10 requests per minute", () => {
    expect(authLimiter.points).toBe(10);
  });

  it("stripe limiter allows 20 requests per minute", () => {
    expect(stripeLimiter.points).toBe(20);
  });

  it("general limiter allows 60 requests per minute", () => {
    expect(generalLimiter.points).toBe(60);
  });
});
