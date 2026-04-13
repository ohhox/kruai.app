import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { AuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// PATCH /api/admin/events/[id] — mark event as resolved
export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    if (!/^\d+$/.test(id)) {
      return NextResponse.json({ error: "Invalid event ID" }, { status: 400 });
    }

    const { error } = await supabase
      .from("system_events")
      .update({ resolved: true, resolved_at: new Date().toISOString() })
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
