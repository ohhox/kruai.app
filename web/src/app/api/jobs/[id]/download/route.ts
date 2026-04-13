import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { supabase, type Job, type User } from "@/lib/supabase";

const FILE_MAP: Record<string, { field: keyof Job; contentType: string; filename: string }> = {
  docx: {
    field: "file_docx",
    contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    filename: "lesson-plan.docx",
  },
  pptx: {
    field: "file_pptx",
    contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    filename: "slides.pptx",
  },
  pdfWorksheet: {
    field: "file_pdf_worksheet",
    contentType: "application/pdf",
    filename: "worksheet.pdf",
  },
  pdfQuiz: {
    field: "file_pdf_quiz",
    contentType: "application/pdf",
    filename: "quiz.pdf",
  },
  pngInfographic: {
    field: "file_png_infographic",
    contentType: "image/png",
    filename: "infographic.png",
  },
};

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth() as User;
    const { id } = await params;
    const url = new URL(req.url);
    const fileKey = url.searchParams.get("file");

    if (!fileKey || !FILE_MAP[fileKey]) {
      return NextResponse.json({ error: "ระบุประเภทไฟล์ไม่ถูกต้อง" }, { status: 400 });
    }

    const { field, contentType, filename } = FILE_MAP[fileKey];

    // admin ดูได้ทุก job, user ดูได้เฉพาะของตัวเอง
    let query = supabase.from("jobs").select("*").eq("id", id);
    if (user.role !== "admin") {
      query = query.eq("user_id", user.id);
    }
    const { data: job, error } = await query.single();

    if (error || !job) {
      return NextResponse.json({ error: "ไม่พบงานนี้" }, { status: 404 });
    }

    const typedJob = job as Job;
    const storagePath = typedJob[field] as string | null;

    if (!storagePath) {
      return NextResponse.json({ error: "ไม่พบไฟล์นี้" }, { status: 404 });
    }

    // ดาวน์โหลดไฟล์จาก Supabase Storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("generated-files")
      .download(storagePath);

    if (downloadError || !fileData) {
      console.error("Storage download failed:", downloadError);
      return NextResponse.json({ error: "ดาวน์โหลดไฟล์ไม่สำเร็จ" }, { status: 500 });
    }

    const buffer = Buffer.from(await fileData.arrayBuffer());

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": buffer.length.toString(),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "เกิดข้อผิดพลาด" }, { status: 500 });
  }
}
