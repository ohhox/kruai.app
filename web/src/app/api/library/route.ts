import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const subject = searchParams.get("subject");
  const grade = searchParams.get("grade");
  const type = searchParams.get("type");
  const tier = searchParams.get("tier");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);
  const offset = (page - 1) * limit;

  let query = supabase
    .from("content")
    .select("id, title, description, subject, grade, type, tier, thumbnail_url, downloads, created_at", { count: "exact" });

  if (subject) query = query.eq("subject", subject);
  if (grade) query = query.eq("grade", grade);
  if (type) query = query.eq("type", type);
  if (tier) query = query.eq("tier", tier);

  const { data: items, count, error } = await query
    .order("downloads", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลได้" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    items: items || [],
    total: count || 0,
    page,
    limit,
  });
}
