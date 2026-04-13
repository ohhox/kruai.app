import Link from "next/link";
import { supabase, type User, type Job } from "@/lib/supabase";
import { notFound } from "next/navigation";
import UserActions from "@/components/admin/UserActions";

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminUserDetailPage({
  params,
}: UserDetailPageProps) {
  const { id } = await params;

  const { data: user, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !user) notFound();

  const typedUser = user as User;

  const { data: jobs } = await supabase
    .from("jobs")
    .select("*")
    .eq("user_id", id)
    .order("created_at", { ascending: false })
    .limit(50);

  const statusColors: Record<string, string> = {
    queued: "bg-gray-100 text-gray-600",
    processing: "bg-yellow-100 text-yellow-700",
    done: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
  };

  return (
    <div>
      <Link
        href="/admin/users"
        className="text-sm text-gray-500 hover:underline"
      >
        ← กลับ
      </Link>

      <h1 className="text-2xl font-bold mt-4 mb-6">
        {typedUser.email}
      </h1>

      {/* User Info */}
      <div className="border border-gray-200 rounded-xl p-6 mb-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-gray-500">ชื่อ</p>
            <p className="font-medium">{typedUser.name || "-"}</p>
          </div>
          <div>
            <p className="text-gray-500">Plan</p>
            <p className="font-medium">{typedUser.plan}</p>
          </div>
          <div>
            <p className="text-gray-500">Role</p>
            <p className="font-medium">{typedUser.role}</p>
          </div>
          <div>
            <p className="text-gray-500">โควต้า</p>
            <p className="font-medium">{typedUser.quota_used}/5</p>
          </div>
          <div>
            <p className="text-gray-500">Stripe Customer</p>
            <p className="font-medium font-mono text-xs">
              {typedUser.stripe_customer_id || "-"}
            </p>
          </div>
          <div>
            <p className="text-gray-500">สมัครเมื่อ</p>
            <p className="font-medium">
              {new Date(typedUser.created_at).toLocaleDateString("th-TH")}
            </p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100">
          <UserActions userId={typedUser.id} currentPlan={typedUser.plan} />
        </div>
      </div>

      {/* Job History */}
      <h2 className="text-lg font-semibold mb-4">ประวัติ Jobs ({(jobs as Job[])?.length ?? 0})</h2>
      {!jobs || jobs.length === 0 ? (
        <p className="text-gray-500 text-sm">ยังไม่มี jobs</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              <th className="pb-2 font-medium">วิชา</th>
              <th className="pb-2 font-medium">ระดับชั้น</th>
              <th className="pb-2 font-medium">หน่วย</th>
              <th className="pb-2 font-medium">สถานะ</th>
              <th className="pb-2 font-medium">วันที่</th>
            </tr>
          </thead>
          <tbody>
            {(jobs as Job[]).map((job) => (
              <tr key={job.id} className="border-b border-gray-100">
                <td className="py-2">{job.subject}</td>
                <td className="py-2">{job.grade}</td>
                <td className="py-2">
                  <Link
                    href={`/admin/jobs/${job.id}`}
                    className="text-blue-600 hover:underline"
                  >
                    {job.unit}
                  </Link>
                </td>
                <td className="py-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[job.status] ?? ""}`}
                  >
                    {job.status}
                  </span>
                </td>
                <td className="py-2 text-gray-500">
                  {new Date(job.created_at).toLocaleDateString("th-TH")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
