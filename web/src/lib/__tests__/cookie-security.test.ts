import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("supabase-browser.ts cookie security", () => {
  const source = readFileSync(
    resolve(__dirname, "../supabase-browser.ts"),
    "utf-8"
  );

  it("includes Secure flag logic for cookies", () => {
    expect(source).toContain("Secure");
  });

  it("access token max-age is 1 hour (3600s), not 400 days", () => {
    // ต้องไม่มี max-age ที่มากกว่า 1 วันสำหรับ access token
    expect(source).not.toContain("max-age=${60 * 60 * 24 * 400}");
    // access token ควรเป็น 1 ชม.
    expect(source).toContain("max-age=${60 * 60}");
  });

  it("refresh token max-age is reasonable (30 days)", () => {
    expect(source).toContain("max-age=${60 * 60 * 24 * 30}");
  });

  it("uses SameSite=Lax", () => {
    expect(source).toContain("SameSite=Lax");
  });
});
