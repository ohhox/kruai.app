import { NextResponse } from "next/server";
import { requireAuth, checkQuota, checkNoActiveJob, AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { enqueueGenerateJob } from "@/lib/queue";
import { sendAlert } from "@/lib/alerts";
import { checkGenerateRateLimit, addRateLimitHeaders } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();

    // Rate limit (admin exempt)
    if (user.role !== "admin") {
      const { response: rateLimited } = await checkGenerateRateLimit(req, user.id);
      if (rateLimited) return rateLimited;
    }

    await checkQuota(user);
    await checkNoActiveJob(user);

    const body = await req.json();
    const { subject, grade, unit } = body;

    if (!subject || !grade || !unit) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลให้ครบ" },
        { status: 400 }
      );
    }

    // สร้าง job record
    const { data: job, error: insertError } = await supabase
      .from("jobs")
      .insert({
        user_id: user.id,
        status: "queued",
        subject,
        grade,
        unit,
      })
      .select("id")
      .single();

    if (insertError || !job) {
      return NextResponse.json(
        { error: "ไม่สามารถสร้างงานได้" },
        { status: 500 }
      );
    }

    // Enqueue ก่อน — ถ้า pg-boss ล่มจะ throw ก่อนเสีย quota
    await enqueueGenerateJob({ jobId: job.id, subject, grade, unit });

    // เพิ่ม quota หลัง enqueue สำเร็จ (เฉพาะ free)
    if (user.plan === "free") {
      await supabase
        .from("users")
        .update({ quota_used: user.quota_used + 1 })
        .eq("id", user.id);
    }

    const response = NextResponse.json({ jobId: job.id });
    return response;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }
    console.error("Generate error:", err);
    sendAlert({
      type: "api_error",
      severity: "critical",
      message: `POST /api/generate — ${err instanceof Error ? err.message : "Unknown error"}`,
      metadata: { stack: err instanceof Error ? err.stack : undefined },
    });
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดภายในระบบ" },
      { status: 500 }
    );
  }
}
