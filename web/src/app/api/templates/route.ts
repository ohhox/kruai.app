import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// GET — ดึง templates ของโรงเรียนตัวเอง
export async function GET() {
  try {
    const user = await requireAuth();

    if (user.plan !== "school" || !user.school_id) {
      return NextResponse.json(
        { error: "เฉพาะแผนโรงเรียนเท่านั้น" },
        { status: 403 }
      );
    }

    const { data: templates, error } = await supabase
      .from("templates")
      .select("*")
      .eq("school_id", user.school_id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "ไม่สามารถดึงข้อมูลได้" },
        { status: 500 }
      );
    }

    return NextResponse.json(templates);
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

// POST — อัปโหลด template ใหม่
export async function POST(req: Request) {
  try {
    const user = await requireAuth();

    if (user.plan !== "school" || !user.school_id) {
      return NextResponse.json(
        { error: "เฉพาะแผนโรงเรียนเท่านั้น" },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const name = formData.get("name") as string;
    const type = (formData.get("type") as string) || "lesson_plan";

    if (!file || !name) {
      return NextResponse.json(
        { error: "กรุณาระบุชื่อและไฟล์" },
        { status: 400 }
      );
    }

    // อัปโหลดไฟล์ไป Supabase Storage
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const storagePath = `templates/${user.school_id}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from("generated-files")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "อัปโหลดไฟล์ไม่สำเร็จ" },
        { status: 500 }
      );
    }

    // สร้าง template record
    const { data: template, error: insertError } = await supabase
      .from("templates")
      .insert({
        school_id: user.school_id,
        uploaded_by: user.id,
        name,
        type,
        file_url: storagePath,
      })
      .select("*")
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: "บันทึกข้อมูลไม่สำเร็จ" },
        { status: 500 }
      );
    }

    return NextResponse.json(template, { status: 201 });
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
