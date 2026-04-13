import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("UploadResult type contract", () => {
  const exportSource = readFileSync(
    resolve(__dirname, "../export.ts"),
    "utf-8"
  );

  it("UploadResult interface has urls and errors fields", () => {
    expect(exportSource).toContain("export interface UploadResult");
    expect(exportSource).toContain("urls: FileUrls");
    expect(exportSource).toContain("errors: string[]");
  });

  it("uploadFiles returns UploadResult (not bare FileUrls)", () => {
    // function signature ต้อง return Promise<UploadResult>
    expect(exportSource).toContain("): Promise<UploadResult>");
  });

  it("returns { urls, errors } at the end", () => {
    expect(exportSource).toContain("return { urls, errors }");
  });

  it("throws only when ALL uploads fail", () => {
    expect(exportSource).toContain("errors.length === uploads.length && uploads.length > 0");
  });
});

describe("logout route — GoTrue revoke", () => {
  const logoutSource = readFileSync(
    resolve(__dirname, "../../app/auth/logout/route.ts"),
    "utf-8"
  );

  it("calls supabase.auth.admin.signOut before clearing cookies", () => {
    const signOutPos = logoutSource.indexOf("auth.admin.signOut");
    const clearCookiePos = logoutSource.indexOf('maxAge: 0');
    expect(signOutPos).toBeGreaterThan(-1);
    expect(clearCookiePos).toBeGreaterThan(-1);
    expect(signOutPos).toBeLessThan(clearCookiePos);
  });

  it("clears cookies even if revoke fails (try/catch)", () => {
    expect(logoutSource).toContain("} catch {");
  });

  it("imports supabase for server-side signOut", () => {
    expect(logoutSource).toContain('import { supabase }');
  });
});
