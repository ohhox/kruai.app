import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AuthError } from "@/lib/auth";

const navItems = [
  { href: "/admin", label: "แดชบอร์ด" },
  { href: "/admin/users", label: "ผู้ใช้" },
  { href: "/admin/content", label: "คลังสื่อ" },
  { href: "/admin/jobs", label: "งานทั้งหมด" },
  { href: "/admin/monitoring", label: "Monitoring" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch (err) {
    if (err instanceof AuthError) {
      if (err.statusCode === 401) redirect("/login");
      redirect("/dashboard");
    }
    throw err;
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-56 border-r border-gray-200 bg-gray-50 flex flex-col">
        <div className="px-4 py-5 border-b border-gray-200">
          <Link href="/admin" className="text-xl font-bold text-primary">
            KruAI Admin
          </Link>
        </div>
        <nav className="flex-1 px-2 py-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-200 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="px-2 py-4 border-t border-gray-200">
          <Link
            href="/dashboard"
            className="block px-3 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-200 transition-colors"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
