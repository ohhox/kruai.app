"use client";

import { getSupabase } from "@/lib/supabase-browser";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();

    // createClient with detectSessionInUrl:true + PKCE will automatically:
    // 1. Read ?code= from the URL
    // 2. Read the verifier from localStorage (set during signInWithOAuth)
    // 3. Exchange code + verifier for a session
    // 4. Fire onAuthStateChange(SIGNED_IN) which syncs token to cookie

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        router.replace("/dashboard");
      }
    });

    // Fallback: check after a delay in case the event already fired
    const timeout = setTimeout(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          router.replace("/dashboard");
        } else {
          setError(true);
        }
      });
    }, 5000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [router]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-500">เข้าสู่ระบบไม่สำเร็จ</p>
        <a href="/login" className="text-primary underline">
          ลองอีกครั้ง
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">กำลังเข้าสู่ระบบ...</p>
    </div>
  );
}
