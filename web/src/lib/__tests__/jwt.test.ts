import { describe, it, expect } from "vitest";
import { isTokenValid } from "../jwt";

/** สร้าง JWT จำลอง (ไม่ได้ sign จริง แต่ format ถูกต้อง) */
function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  const sig = btoa("fake-signature");
  return `${header}.${body}.${sig}`;
}

describe("isTokenValid", () => {
  it("accepts a token with exp in the future", () => {
    const token = makeJwt({ exp: Date.now() / 1000 + 3600 });
    expect(isTokenValid(token)).toBe(true);
  });

  it("rejects a token with exp in the past", () => {
    const token = makeJwt({ exp: Date.now() / 1000 - 120 });
    expect(isTokenValid(token)).toBe(false);
  });

  it("accepts a token expired within the 30s clock-skew buffer", () => {
    const token = makeJwt({ exp: Date.now() / 1000 - 15 });
    expect(isTokenValid(token)).toBe(true);
  });

  it("rejects a token with no exp claim", () => {
    const token = makeJwt({ sub: "user-123" });
    expect(isTokenValid(token)).toBe(false);
  });

  it("rejects a token with non-numeric exp", () => {
    const token = makeJwt({ exp: "not-a-number" });
    expect(isTokenValid(token)).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(isTokenValid("")).toBe(false);
  });

  it("rejects a malformed token (not 3 parts)", () => {
    expect(isTokenValid("abc.def")).toBe(false);
    expect(isTokenValid("single")).toBe(false);
  });

  it("rejects a token with invalid base64 payload", () => {
    expect(isTokenValid("a.!!!invalid!!!.c")).toBe(false);
  });

  it("handles base64url characters (- and _)", () => {
    // สร้าง payload ที่มี base64url chars
    const payload = { exp: Date.now() / 1000 + 3600, data: "a+b/c" };
    const body = btoa(JSON.stringify(payload))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const token = `${btoa("{}")}.${body}.${btoa("sig")}`;
    expect(isTokenValid(token)).toBe(true);
  });
});
