import { NextResponse } from "next/server";
import { requireAuth, checkQuota, checkNoActiveJob, AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { processJob } from "@/lib/agents";
import { sendAlert } from "@/lib/alerts";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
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

    // เพิ่ม quota (เฉพาะ free)
    if (user.plan === "free") {
      await supabase
        .from("users")
        .update({ quota_used: user.quota_used + 1 })
        .eq("id", user.id);
    }

    // Trigger agent processing (fire-and-forget)
    processJob(job.id, { subject, grade, unit }).catch((err) => {
      console.error("Agent processing failed:", err);
    });

    return NextResponse.json({ jobId: job.id });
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
