import { supabase } from "@/lib/supabase";

interface AdminStats {
  total_users: number;
  pro_users: number;
  school_users: number;
  new_users: number;
  total_jobs: number;
  done_jobs: number;
  failed_jobs: number;
  active_jobs: number;
  total_content: number;
  subscribers: number;
}

export default async function AdminDashboardPage() {
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  // 1 RPC call แทน 10 queries — ลด network round trips ผ่าน Kong
  const { data, error } = await supabase.rpc("get_admin_stats", {
    since: thirtyDaysAgo,
  });

  const rpcFailed = !!(error || !data);
  if (rpcFailed) {
    console.error("get_admin_stats RPC failed:", error);
  }

  const d: AdminStats = rpcFailed
    ? { total_users: 0, pro_users: 0, school_users: 0, new_users: 0,
        total_jobs: 0, done_jobs: 0, failed_jobs: 0, active_jobs: 0,
        total_content: 0, subscribers: 0 }
    : data;

  const stats = [
    { label: "ผู้ใช้ทั้งหมด", value: d.total_users },
    { label: "Pro", value: d.pro_users },
    { label: "School", value: d.school_users },
    { label: "ใหม่ 30 วัน", value: d.new_users },
    { label: "Jobs ทั้งหมด", value: d.total_jobs },
    { label: "สำเร็จ", value: d.done_jobs },
    { label: "ล้มเหลว", value: d.failed_jobs },
    { label: "กำลังทำ", value: d.active_jobs },
    { label: "สื่อในคลัง", value: d.total_content },
    { label: "Subscribers", value: d.subscribers },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">แดชบอร์ด Admin</h1>
      {rpcFailed && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 text-red-700 text-sm">
          ⚠ ดึงข้อมูลสถิติไม่สำเร็จ — ตัวเลขด้านล่างอาจไม่ถูกต้อง
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="border border-gray-200 rounded-xl p-4"
          >
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="text-2xl font-bold mt-1">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
