import Link from "next/link";
import { supabase, type Job, type User } from "@/lib/supabase";

interface JobsPageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

const statusColors: Record<string, string> = {
  queued: "bg-gray-100 text-gray-600",
  processing: "bg-yellow-100 text-yellow-700",
  done: "bg-green-100 text-green-700",
  partial: "bg-orange-100 text-orange-700",
  failed: "bg-red-100 text-red-700",
};

export default async function AdminJobsPage({ searchParams }: JobsPageProps) {
  const params = await searchParams;
  const statusFilter = params.status || "";
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  let query = supabase
    .from("jobs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }

  const { data: jobs, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);
  const typedJobs = (jobs || []) as Job[];

  // Batch lookup user emails
  const userIds = [...new Set(typedJobs.map((j) => j.user_id))];
  const { data: users } = userIds.length
    ? await supabase.from("users").select("id, email").in("id", userIds)
    : { data: [] };
  const userMap = new Map(
    ((users || []) as Pick<User, "id" | "email">[]).map((u) => [u.id, u.email])
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">งานทั้งหมด</h1>

      {/* Filter */}
      <form className="flex gap-3 mb-6">
        <select
          name="status"
          defaultValue={statusFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทุกสถานะ</option>
          <option value="queued">queued</option>
          <option value="processing">processing</option>
          <option value="done">done</option>
          <option value="partial">partial</option>
          <option value="failed">failed</option>
        </select>
        <button
          type="submit"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm"
        >
          กรอง
        </button>
      </form>

      <p className="text-sm text-gray-500 mb-4">ทั้งหมด {count ?? 0} งาน</p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              <th className="pb-2 font-medium">ผู้ใช้</th>
              <th className="pb-2 font-medium">วิชา</th>
              <th className="pb-2 font-medium">ชั้น</th>
              <th className="pb-2 font-medium">หน่วย</th>
              <th className="pb-2 font-medium">สถานะ</th>
              <th className="pb-2 font-medium">ข้อมูล</th>
              <th className="pb-2 font-medium">ไฟล์</th>
              <th className="pb-2 font-medium">วันที่</th>
            </tr>
          </thead>
          <tbody>
            {typedJobs.map((job) => {
              const hasContent = !!job.raw_content_json;
              const hasMedia = !!job.raw_media_json;
              const fileCount = [
                job.file_docx,
                job.file_pptx,
                job.file_pdf_worksheet,
                job.file_pdf_quiz,
                job.file_png_infographic,
              ].filter(Boolean).length;

              return (
                <tr key={job.id} className="border-b border-gray-100">
                  <td className="py-3 text-gray-600">
                    {userMap.get(job.user_id) || job.user_id.slice(0, 8)}
                  </td>
                  <td className="py-3">{job.subject}</td>
                  <td className="py-3">{job.grade}</td>
                  <td className="py-3">
                    <Link
                      href={`/admin/jobs/${job.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {job.unit}
                    </Link>
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[job.status] ?? ""}`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex gap-1">
                      <span
                        className={`w-2 h-2 rounded-full mt-1 ${hasContent ? "bg-green-500" : "bg-gray-300"}`}
                        title={hasContent ? "มี content" : "ไม่มี content"}
                      />
                      <span
                        className={`w-2 h-2 rounded-full mt-1 ${hasMedia ? "bg-green-500" : "bg-gray-300"}`}
                        title={hasMedia ? "มี media" : "ไม่มี media"}
                      />
                    </div>
                  </td>
                  <td className="py-3 text-gray-500">
                    {fileCount > 0 ? (
                      <span className="text-green-600 font-medium">
                        {fileCount}/5
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="py-3 text-gray-500 whitespace-nowrap">
                    {new Date(job.created_at).toLocaleDateString("th-TH")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Error summary for failed jobs */}
      {typedJobs.some((j) => (j.status === "failed" || j.status === "partial") && j.error) && (
        <div className="mt-6 space-y-2">
          <p className="text-sm font-medium text-red-600">Errors:</p>
          {typedJobs
            .filter((j) => (j.status === "failed" || j.status === "partial") && j.error)
            .map((j) => (
              <div
                key={j.id}
                className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs"
              >
                <Link
                  href={`/admin/jobs/${j.id}`}
                  className="text-red-700 font-medium hover:underline"
                >
                  {j.unit}
                </Link>
                <span className="text-red-500 ml-2">{j.error}</span>
              </div>
            ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const urlParams = new URLSearchParams();
            if (statusFilter) urlParams.set("status", statusFilter);
            urlParams.set("page", p.toString());
            return (
              <Link
                key={p}
                href={`/admin/jobs?${urlParams.toString()}`}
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
