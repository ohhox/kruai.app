import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// DELETE — ลบ template
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    if (user.plan !== "school" || !user.school_id) {
      return NextResponse.json(
        { error: "เฉพาะแผนโรงเรียนเท่านั้น" },
        { status: 403 }
      );
    }

    // ตรวจสอบว่า template เป็นของโรงเรียนนี้
    const { data: template } = await supabase
      .from("templates")
      .select("id, file_url, school_id")
      .eq("id", id)
      .single();

    if (!template || template.school_id !== user.school_id) {
      return NextResponse.json(
        { error: "ไม่พบ template นี้" },
        { status: 404 }
      );
    }

    // ลบไฟล์จาก Storage
    await supabase.storage
      .from("generated-files")
      .remove([template.file_url]);

    // ลบ record
    await supabase.from("templates").delete().eq("id", id);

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
