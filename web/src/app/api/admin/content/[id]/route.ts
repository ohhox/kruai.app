import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-auth";
import { AuthError } from "@/lib/auth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    // อนุญาตให้แก้ได้เฉพาะ fields ที่กำหนด
    const allowedFields = [
      "title",
      "description",
      "subject",
      "grade",
      "type",
      "tier",
    ];
    const updates: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (key in body) {
        updates[key] = body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "ไม่มีข้อมูลที่จะอัปเดต" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("content")
      .update(updates)
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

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

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // ดึง content เพื่อลบไฟล์ด้วย
    const { data: content } = await supabase
      .from("content")
      .select("file_url, thumbnail_url")
      .eq("id", id)
      .single();

    if (content) {
      // ลบไฟล์จาก storage
      const filesToDelete = [content.file_url, content.thumbnail_url].filter(
        Boolean
      ) as string[];
      if (filesToDelete.length > 0) {
        await supabase.storage.from("generated-files").remove(filesToDelete);
      }
    }

    // ลบ row
    const { error } = await supabase.from("content").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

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
