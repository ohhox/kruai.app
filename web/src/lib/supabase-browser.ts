import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Browser-only Supabase client.
 * Uses PKCE flow with localStorage (NOT cookies).
 * This avoids the middleware cookie-clearing issue that @supabase/ssr caused.
 */
export function getSupabase(): SupabaseClient {
  if (client) return client;

  client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        flowType: "pkce",
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
        // Default storage = localStorage — verifier survives page navigation
        // and is NOT affected by server-side middleware
      },
    }
  );

  // Sync access token → cookie so server (middleware + API) can read it
  // access token: max-age = 1 ชม. (ตรงกับ Supabase JWT TTL)
  // refresh token: max-age = 30 วัน (ใช้ต่ออายุ session)
  client.auth.onAuthStateChange((_event, session) => {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    if (session?.access_token) {
      document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=${60 * 60}; SameSite=Lax${secure}`;
      document.cookie = `sb-refresh-token=${session.refresh_token}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
    } else {
      document.cookie = `sb-access-token=; path=/; max-age=0; SameSite=Lax${secure}`;
      document.cookie = `sb-refresh-token=; path=/; max-age=0; SameSite=Lax${secure}`;
    }
  });

  return client;
}
