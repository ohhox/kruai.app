import Link from "next/link";
import { supabase, type User } from "@/lib/supabase";
import UserActions from "@/components/admin/UserActions";

interface UsersPageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminUsersPage({
  searchParams,
}: UsersPageProps) {
  const params = await searchParams;
  const search = params.search || "";
  const planFilter = params.plan || "";
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  let query = supabase
    .from("users")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    query = query.ilike("email", `%${search}%`);
  }
  if (planFilter) {
    query = query.eq("plan", planFilter);
  }

  const { data: users, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">จัดการผู้ใช้</h1>

      {/* Search & Filter */}
      <form className="flex gap-3 mb-6">
        <input
          name="search"
          defaultValue={search}
          placeholder="ค้นหา email..."
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 max-w-xs"
        />
        <select
          name="plan"
          defaultValue={planFilter}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">ทุก plan</option>
          <option value="free">free</option>
          <option value="pro">pro</option>
          <option value="school">school</option>
        </select>
        <button
          type="submit"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm"
        >
          ค้นหา
        </button>
      </form>

      <p className="text-sm text-gray-500 mb-4">ทั้งหมด {count ?? 0} คน</p>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              <th className="pb-2 font-medium">Email</th>
              <th className="pb-2 font-medium">ชื่อ</th>
              <th className="pb-2 font-medium">Plan</th>
              <th className="pb-2 font-medium">โควต้า</th>
              <th className="pb-2 font-medium">Role</th>
              <th className="pb-2 font-medium">สมัครเมื่อ</th>
              <th className="pb-2 font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {(users as User[])?.map((user) => (
              <tr key={user.id} className="border-b border-gray-100">
                <td className="py-3">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="text-blue-600 hover:underline"
                  >
                    {user.email}
                  </Link>
                </td>
                <td className="py-3">{user.name || "-"}</td>
                <td className="py-3">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      user.plan === "pro"
                        ? "bg-purple-100 text-purple-700"
                        : user.plan === "school"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {user.plan}
                  </span>
                </td>
                <td className="py-3">{user.quota_used}/5</td>
                <td className="py-3">
                  {user.role === "admin" && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">
                      admin
                    </span>
                  )}
                </td>
                <td className="py-3 text-gray-500">
                  {new Date(user.created_at).toLocaleDateString("th-TH")}
                </td>
                <td className="py-3">
                  <UserActions userId={user.id} currentPlan={user.plan} />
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
            if (search) urlParams.set("search", search);
            if (planFilter) urlParams.set("plan", planFilter);
            urlParams.set("page", p.toString());
            return (
              <Link
                key={p}
                href={`/admin/users?${urlParams.toString()}`}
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
