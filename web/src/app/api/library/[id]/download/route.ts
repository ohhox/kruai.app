import { NextResponse } from "next/server";
import { supabase, createSupabaseServerClient } from "@/lib/supabase";
import type { Content } from "@/lib/supabase";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // ดึง content record
  const { data: content, error } = await supabase
    .from("content")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !content) {
    return NextResponse.json({ error: "ไม่พบเนื้อหานี้" }, { status: 404 });
  }

  const typedContent = content as Content;

  // Pro tier ต้อง login + เช็ค plan
  if (typedContent.tier === "pro") {
    const authClient = await createSupabaseServerClient();
    const {
      data: { user: authUser },
    } = await authClient.auth.getUser();

    if (!authUser) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบเพื่อดาวน์โหลดสื่อ Pro" },
        { status: 401 }
      );
    }

    const { data: user } = await supabase
      .from("users")
      .select("plan")
      .eq("auth_id", authUser.id)
      .single();

    if (!user || user.plan === "free") {
      return NextResponse.json(
        { error: "กรุณาอัปเกรดเป็น Pro เพื่อดาวน์โหลดสื่อนี้" },
        { status: 403 }
      );
    }
  }

  // เพิ่ม download count
  await supabase
    .from("content")
    .update({ downloads: typedContent.downloads + 1 })
    .eq("id", id);

  // สร้าง signed URL
  const { data: signedUrl } = await supabase.storage
    .from("generated-files")
    .createSignedUrl(typedContent.file_url, 60);

  if (!signedUrl?.signedUrl) {
    return NextResponse.json(
      { error: "ไม่สามารถสร้างลิงก์ดาวน์โหลดได้" },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signedUrl.signedUrl);
}
