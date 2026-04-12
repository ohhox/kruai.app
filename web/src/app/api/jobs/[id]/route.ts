import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { supabase, type Job } from "@/lib/supabase";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const { data: job, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !job) {
      return NextResponse.json({ error: "ไม่พบงานนี้" }, { status: 404 });
    }

    const typedJob = job as Job;

    // Build response
    const response: Record<string, unknown> = {
      id: typedJob.id,
      status: typedJob.status,
      subject: typedJob.subject,
      grade: typedJob.grade,
      unit: typedJob.unit,
      created_at: typedJob.created_at,
      completed_at: typedJob.completed_at,
    };

    if (typedJob.status === "failed") {
      response.error = typedJob.error;
    }

    if (typedJob.status === "done") {
      // Generate signed URLs for files
      const files: Record<string, string> = {};
      const fileFields = {
        docx: typedJob.file_docx,
        pptx: typedJob.file_pptx,
        pdfWorksheet: typedJob.file_pdf_worksheet,
        pdfQuiz: typedJob.file_pdf_quiz,
        pngInfographic: typedJob.file_png_infographic,
      };

      for (const [key, path] of Object.entries(fileFields)) {
        if (path) {
          const { data } = await supabase.storage
            .from("generated-files")
            .createSignedUrl(path, 60);
          if (data?.signedUrl) {
            files[key] = data.signedUrl;
          }
        }
      }

      response.files = files;
    }

    return NextResponse.json(response);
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
