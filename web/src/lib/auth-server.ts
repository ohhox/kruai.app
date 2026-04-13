import { cookies } from "next/headers";
import { supabase } from "./supabase";

/**
 * อ่าน access token จาก cookie แล้ว verify กับ GoTrue
 * คืน auth user หรือ null
 */
export async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("sb-access-token")?.value;
  if (!token) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser(token);

  return user;
}
