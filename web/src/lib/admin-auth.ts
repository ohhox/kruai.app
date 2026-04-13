import { requireAuth, AuthError } from "./auth";
import type { User } from "./supabase";

/**
 * ตรวจสิทธิ์ admin — เรียก requireAuth() แล้วเช็ค role
 */
export async function requireAdmin(): Promise<User> {
  const user = await requireAuth();
  if (user.role !== "admin") {
    throw new AuthError("ไม่มีสิทธิ์เข้าถึง", 403);
  }
  return user;
}
