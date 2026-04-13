import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

// Extract sanitizeFilename logic for testing
// (mirrors the function in api/admin/content/route.ts)
function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() || "file";
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return safe.startsWith(".") ? `_${safe}` : safe || "file";
}

describe("sanitizeFilename", () => {
  it("keeps normal filenames unchanged", () => {
    expect(sanitizeFilename("document.pdf")).toBe("document.pdf");
    expect(sanitizeFilename("my-file_v2.docx")).toBe("my-file_v2.docx");
  });

  it("strips directory traversal paths (unix)", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("../../../secret.txt")).toBe("secret.txt");
  });

  it("strips directory traversal paths (windows)", () => {
    expect(sanitizeFilename("..\\..\\windows\\system32\\config")).toBe("config");
    expect(sanitizeFilename("C:\\Users\\admin\\file.txt")).toBe("file.txt");
  });

  it("replaces special characters with underscore", () => {
    expect(sanitizeFilename("file name (1).pdf")).toBe("file_name__1_.pdf");
    expect(sanitizeFilename("สื่อการเรียน.pdf")).toBe("____________.pdf");
  });

  it("prefixes dotfiles with underscore", () => {
    expect(sanitizeFilename(".htaccess")).toBe("_.htaccess");
    expect(sanitizeFilename(".env")).toBe("_.env");
  });

  it("handles empty-ish inputs", () => {
    expect(sanitizeFilename("")).toBe("file");
    expect(sanitizeFilename("/")).toBe("file");
  });
});

describe("content upload route source", () => {
  const source = readFileSync(
    resolve(__dirname, "../../app/api/admin/content/route.ts"),
    "utf-8"
  );

  it("has MAX_FILE_SIZE constant", () => {
    expect(source).toContain("MAX_FILE_SIZE");
  });

  it("checks file.size before reading into Buffer", () => {
    // file.size check ต้องมาก่อน file.arrayBuffer()
    const sizeCheckPos = source.indexOf("file.size > MAX_FILE_SIZE");
    const arrayBufferPos = source.indexOf("file.arrayBuffer()");
    expect(sizeCheckPos).toBeGreaterThan(-1);
    expect(arrayBufferPos).toBeGreaterThan(-1);
    expect(sizeCheckPos).toBeLessThan(arrayBufferPos);
  });

  it("uses sanitizeFilename for file path", () => {
    expect(source).toContain("sanitizeFilename(file.name)");
  });

  it("uses sanitizeFilename for thumbnail path", () => {
    expect(source).toContain("sanitizeFilename(thumbnail.name)");
  });

  it("has thumbnail size limit", () => {
    expect(source).toContain("MAX_THUMB_SIZE");
    expect(source).toContain("thumbnail.size > MAX_THUMB_SIZE");
  });
});
