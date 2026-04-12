import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const user = await requireAuth();

    const { data: jobs, error } = await supabase
      .from("jobs")
      .select("id, status, subject, grade, unit, created_at, completed_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: "ไม่สามารถดึงข้อมูลได้" },
        { status: 500 }
      );
    }

    return NextResponse.json(jobs);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาด" },
      { status: 500 }
    );
  }
}
