/**
 * Decode JWT payload และเช็ค exp claim
 * คืน true ถ้า token ยังไม่หมดอายุ, false ถ้าหมดอายุหรือ malformed
 * (signature verification ทำใน requireAuth() → supabase.auth.getUser())
 */
export function isTokenValid(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;

    // base64url → base64 (restore padding + replace URL-safe chars)
    let payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    payload += "=".repeat((4 - (payload.length % 4)) % 4);
    const decoded = JSON.parse(atob(payload));

    if (!decoded.exp || typeof decoded.exp !== "number") return false;

    // ให้ buffer 30 วินาทีเผื่อ clock skew
    return decoded.exp > Date.now() / 1000 - 30;
  } catch {
    return false;
  }
}
