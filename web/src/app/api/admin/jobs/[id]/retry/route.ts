import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-auth";
import { AuthError } from "@/lib/auth";
import { enqueueGenerateJob } from "@/lib/queue";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // ดึง job เดิม
    const { data: job, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !job) {
      return NextResponse.json({ error: "ไม่พบ job นี้" }, { status: 404 });
    }

    if (job.status !== "failed") {
      return NextResponse.json(
        { error: "ลองใหม่ได้เฉพาะ job ที่ล้มเหลว" },
        { status: 400 }
      );
    }

    // Reset status
    await supabase
      .from("jobs")
      .update({ status: "queued", error: null })
      .eq("id", id);

    // Enqueue via pg-boss (persistent queue with retry + timeout)
    await enqueueGenerateJob({
      jobId: id,
      subject: job.subject,
      grade: job.grade,
      unit: job.unit,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json({ error: "เกิดข้อผิดพลาด" }, { status: 500 });
  }
}
