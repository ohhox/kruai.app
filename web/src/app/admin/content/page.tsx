import Link from "next/link";
import { supabase, type Content } from "@/lib/supabase";
import ContentActions from "@/components/admin/ContentActions";

interface ContentPageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminContentPage({
  searchParams,
}: ContentPageProps) {
  const params = await searchParams;
  const typeFilter = params.type || "";
  const tierFilter = params.tier || "";
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  let query = supabase
    .from("content")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (typeFilter) query = query.eq("type", typeFilter);
  if (tierFilter) query = query.eq("tier", tierFilter);

  const { data: items, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);
  const contentItems = (items || []) as Content[];

  const typeLabels: Record<string, string> = {
    worksheet: "ใบงาน",
    quiz: "แบบทดสอบ",
    slide: "สไลด์",
    infographic: "อินโฟกราฟิก",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">คลังสื่อ</h1>
        <Link
          href="/admin/content/new"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-hover transition-colors"
        >
          เพิ่มสื่อใหม่
        </Link>
      </div>

      {/* Filter */}
      <form className="flex gap-3 mb-6">
        <select
          name="type"
          defaultValue={typeFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทุกประเภท</option>
          <option value="worksheet">ใบงาน</option>
          <option value="quiz">แบบทดสอบ</option>
          <option value="slide">สไลด์</option>
          <option value="infographic">อินโฟกราฟิก</option>
        </select>
        <select
          name="tier"
          defaultValue={tierFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทุก tier</option>
          <option value="free">free</option>
          <option value="pro">pro</option>
        </select>
        <button
          type="submit"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm"
        >
          กรอง
        </button>
      </form>

      <p className="text-sm text-gray-500 mb-4">ทั้งหมด {count ?? 0} รายการ</p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              <th className="pb-2 font-medium">ชื่อ</th>
              <th className="pb-2 font-medium">วิชา</th>
              <th className="pb-2 font-medium">ชั้น</th>
              <th className="pb-2 font-medium">ประเภท</th>
              <th className="pb-2 font-medium">Tier</th>
              <th className="pb-2 font-medium">ดาวน์โหลด</th>
              <th className="pb-2 font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {contentItems.map((item) => (
              <tr key={item.id} className="border-b border-gray-100">
                <td className="py-3 max-w-xs truncate">{item.title}</td>
                <td className="py-3">{item.subject}</td>
                <td className="py-3">{item.grade}</td>
                <td className="py-3">{typeLabels[item.type] || item.type}</td>
                <td className="py-3">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      item.tier === "pro"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {item.tier}
                  </span>
                </td>
                <td className="py-3">{item.downloads}</td>
                <td className="py-3">
                  <ContentActions
                    contentId={item.id}
                    currentTier={item.tier}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const urlParams = new URLSearchParams();
            if (typeFilter) urlParams.set("type", typeFilter);
            if (tierFilter) urlParams.set("tier", tierFilter);
            urlParams.set("page", p.toString());
            return (
              <Link
                key={p}
                href={`/admin/content?${urlParams.toString()}`}
                className={`px-3 py-1 rounded text-sm ${
                  p === page
                    ? "bg-primary text-white"
                    : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {p}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
