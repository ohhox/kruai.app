import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("000_roles.sql security", () => {
  const sql = readFileSync(
    resolve(__dirname, "../../../supabase/migrations/000_roles.sql"),
    "utf-8"
  );

  it("does not contain placeholder passwords", () => {
    expect(sql).not.toContain("POSTGRES_PASSWORD_PLACEHOLDER");
  });

  it("does not contain any PASSWORD clause with literal values", () => {
    // จับ PASSWORD 'xxx' หรือ PASSWORD "xxx" — ควรตั้ง password ตอน deploy
    const passwordLiteralPattern = /PASSWORD\s+['"][^'"]+['"]/i;
    expect(sql).not.toMatch(passwordLiteralPattern);
  });
});
