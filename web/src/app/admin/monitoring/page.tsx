import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ResolveButton from "@/components/admin/ResolveButton";

interface MonitoringPageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

interface SystemEvent {
  id: number;
  created_at: string;
  type: string;
  severity: string;
  message: string;
  metadata: Record<string, unknown>;
  resolved: boolean;
  resolved_at: string | null;
}

const severityColors: Record<string, string> = {
  critical: "bg-red-100 text-red-700",
  warning: "bg-orange-100 text-orange-700",
  info: "bg-blue-100 text-blue-700",
};

const typeLabels: Record<string, string> = {
  pipeline_error: "Pipeline",
  job_stuck: "Job ค้าง",
  stripe_error: "Stripe",
  api_error: "API Error",
};

export default async function AdminMonitoringPage({
  searchParams,
}: MonitoringPageProps) {
  const params = await searchParams;
  const typeFilter = params.type || "";
  const severityFilter = params.severity || "";
  const resolvedFilter = params.resolved || "";
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  let query = supabase
    .from("system_events")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (typeFilter) query = query.eq("type", typeFilter);
  if (severityFilter) query = query.eq("severity", severityFilter);
  if (resolvedFilter === "yes") query = query.eq("resolved", true);
  if (resolvedFilter === "no") query = query.eq("resolved", false);

  const { data: events, count, error } = await query;
  const typedEvents = (events || []) as SystemEvent[];
  const totalPages = Math.ceil((count || 0) / limit);

  // สรุปจำนวน unresolved ตาม severity
  const [
    { count: criticalCount },
    { count: warningCount },
    { count: activeJobCount },
    { count: failedJobCount },
  ] = await Promise.all([
    supabase
      .from("system_events")
      .select("id", { count: "exact", head: true })
      .eq("severity", "critical")
      .eq("resolved", false),
    supabase
      .from("system_events")
      .select("id", { count: "exact", head: true })
      .eq("severity", "warning")
      .eq("resolved", false),
    supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .in("status", ["queued", "processing"]),
    supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "failed")
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Monitoring</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-red-700 text-sm">
          ไม่สามารถโหลดข้อมูลได้: {error.message}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-600">Critical (ยังไม่แก้)</p>
          <p className="text-2xl font-bold text-red-700">
            {criticalCount ?? 0}
          </p>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <p className="text-sm text-orange-600">Warning (ยังไม่แก้)</p>
          <p className="text-2xl font-bold text-orange-700">
            {warningCount ?? 0}
          </p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="text-sm text-gray-600">Events ทั้งหมด</p>
          <p className="text-2xl font-bold text-gray-700">{count ?? 0}</p>
        </div>
      </div>

      {/* Job Queue Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-600">Active Jobs (queued + processing)</p>
          <p className="text-2xl font-bold text-blue-700">
            {activeJobCount ?? 0}
          </p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-600">Failed Jobs (24 ชม.)</p>
          <p className="text-2xl font-bold text-red-700">
            {failedJobCount ?? 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <form className="flex gap-3 mb-6 flex-wrap">
        <select
          name="type"
          defaultValue={typeFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทุกประเภท</option>
          <option value="pipeline_error">Pipeline</option>
          <option value="job_stuck">Job ค้าง</option>
          <option value="stripe_error">Stripe</option>
          <option value="api_error">API Error</option>
        </select>
        <select
          name="severity"
          defaultValue={severityFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทุกระดับ</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>
        <select
          name="resolved"
          defaultValue={resolvedFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทั้งหมด</option>
          <option value="no">ยังไม่แก้</option>
          <option value="yes">แก้ไขแล้ว</option>
        </select>
        <button
          type="submit"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm"
        >
          กรอง
        </button>
      </form>

      <p className="text-sm text-gray-500 mb-4">
        แสดง {typedEvents.length} จาก {count ?? 0} รายการ
      </p>

      {/* Events table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              <th className="pb-2 font-medium">เวลา</th>
              <th className="pb-2 font-medium">ประเภท</th>
              <th className="pb-2 font-medium">ระดับ</th>
              <th className="pb-2 font-medium">ข้อความ</th>
              <th className="pb-2 font-medium">Job</th>
              <th className="pb-2 font-medium">สถานะ</th>
              <th className="pb-2 font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {typedEvents.map((event) => {
              const jobId = event.metadata?.job_id as string | undefined;
              return (
                <tr key={event.id} className="border-b border-gray-100">
                  <td className="py-3 text-gray-500 whitespace-nowrap">
                    {new Date(event.created_at).toLocaleString("th-TH")}
                  </td>
                  <td className="py-3">
                    <span className="text-xs font-medium">
                      {typeLabels[event.type] || event.type}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${severityColors[event.severity] ?? ""}`}
                    >
                      {event.severity}
                    </span>
                  </td>
                  <td className="py-3 max-w-md truncate" title={event.message}>
                    {event.message}
                  </td>
                  <td className="py-3">
                    {jobId ? (
                      <Link
                        href={`/admin/jobs/${jobId}`}
                        className="text-blue-600 hover:underline text-xs"
                      >
                        {jobId.slice(0, 8)}...
                      </Link>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="py-3">
                    {event.resolved ? (
                      <span className="text-green-600 text-xs">แก้ไขแล้ว</span>
                    ) : (
                      <span className="text-red-500 text-xs">ยังไม่แก้</span>
                    )}
                  </td>
                  <td className="py-3">
                    {!event.resolved && (
                      <ResolveButton eventId={event.id} />
                    )}
                  </td>
                </tr>
              );
            })}
            {typedEvents.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-gray-400">
                  ไม่มี events
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
            const urlParams = new URLSearchParams();
            if (typeFilter) urlParams.set("type", typeFilter);
            if (severityFilter) urlParams.set("severity", severityFilter);
            if (resolvedFilter) urlParams.set("resolved", resolvedFilter);
            urlParams.set("page", p.toString());
            return (
              <Link
                key={p}
                href={`/admin/monitoring?${urlParams.toString()}`}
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
