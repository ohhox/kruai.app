import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { supabase, type Job } from "@/lib/supabase";
import JobCard from "@/components/JobCard";
import QuotaBadge from "@/components/QuotaBadge";

export default async function DashboardPage() {
  const user = await requireAuth();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-primary">
            KruAI
          </Link>
          <div className="flex items-center gap-4">
            <QuotaBadge plan={user.plan} quotaUsed={user.quota_used} />
            <form action="/auth/logout" method="POST">
              <button
                type="submit"
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                ออกจากระบบ
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">แดชบอร์ด</h1>
          <div className="flex items-center gap-3">
            {user.plan === "school" && (
              <Link
                href="/templates"
                className="border border-gray-300 text-gray-700 px-4 py-2.5 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Template โรงเรียน
              </Link>
            )}
            <Link
              href="/generate"
              className="bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-colors"
            >
              สร้างสื่อใหม่
            </Link>
          </div>
        </div>

        {/* Job History */}
        <section>
          <h2 className="text-lg font-semibold mb-4">ประวัติการสร้าง</h2>
          {!jobs || jobs.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-gray-300 rounded-xl">
              <p className="text-gray-500 mb-4">
                ยังไม่มีสื่อที่สร้าง เริ่มสร้างสื่อชิ้นแรกเลย!
              </p>
              <Link
                href="/generate"
                className="inline-block bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-hover transition-colors"
              >
                สร้างสื่อใหม่
              </Link>
            </div>
          ) : (
            <div className="grid gap-4">
              {(jobs as Job[]).map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
