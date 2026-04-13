import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-auth";
import { AuthError } from "@/lib/auth";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_THUMB_SIZE = 5 * 1024 * 1024; // 5 MB

/** ลบ path traversal chars และอักขระพิเศษ เหลือแค่ a-z 0-9 . - _ */
function sanitizeFilename(name: string): string {
  // เอาเฉพาะชื่อไฟล์ (ตัด directory separators ทั้งหมด)
  const base = name.split(/[\\/]/).pop() || "file";
  // เก็บเฉพาะ safe characters
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  // ป้องกันชื่อขึ้นต้นด้วย . (hidden file / dotfile)
  return safe.startsWith(".") ? `_${safe}` : safe || "file";
}

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const formData = await req.formData();
    const title = formData.get("title") as string;
    const description = (formData.get("description") as string) || null;
    const subject = formData.get("subject") as string;
    const grade = formData.get("grade") as string;
    const type = formData.get("type") as string;
    const tier = formData.get("tier") as string;
    const file = formData.get("file") as File;
    const thumbnail = formData.get("thumbnail") as File | null;

    if (!title || !subject || !grade || !type || !tier || !file) {
      return NextResponse.json(
        { error: "กรุณากรอกข้อมูลให้ครบ" },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `ไฟล์ใหญ่เกินไป (สูงสุด ${MAX_FILE_SIZE / 1024 / 1024} MB)` },
        { status: 400 }
      );
    }

    // Upload file — sanitize filename to prevent path traversal
    const timestamp = Date.now();
    const filePath = `content/${timestamp}-${sanitizeFilename(file.name)}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("generated-files")
      .upload(filePath, fileBuffer, {
        contentType: file.type,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `อัปโหลดไฟล์ไม่สำเร็จ: ${uploadError.message}` },
        { status: 500 }
      );
    }

    // Upload thumbnail if provided
    let thumbnailUrl: string | null = null;
    if (thumbnail && thumbnail.size > 0) {
      if (thumbnail.size > MAX_THUMB_SIZE) {
        return NextResponse.json(
          { error: `thumbnail ใหญ่เกินไป (สูงสุด ${MAX_THUMB_SIZE / 1024 / 1024} MB)` },
          { status: 400 }
        );
      }

      const thumbPath = `content/thumbs/${timestamp}-${sanitizeFilename(thumbnail.name)}`;
      const thumbBuffer = Buffer.from(await thumbnail.arrayBuffer());

      const { error: thumbError } = await supabase.storage
        .from("generated-files")
        .upload(thumbPath, thumbBuffer, {
          contentType: thumbnail.type,
        });

      if (!thumbError) {
        thumbnailUrl = thumbPath;
      }
    }

    // Insert content row
    const { data, error: insertError } = await supabase
      .from("content")
      .insert({
        title,
        description,
        subject,
        grade,
        type,
        tier,
        source: "teacher",
        file_url: filePath,
        thumbnail_url: thumbnailUrl,
        downloads: 0,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, content: data });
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
