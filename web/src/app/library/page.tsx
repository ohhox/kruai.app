import Link from "next/link";
import { supabase, createSupabaseServerClient, type Content } from "@/lib/supabase";
import ContentCard from "@/components/ContentCard";
import LibraryFilters from "@/components/LibraryFilters";

interface LibraryPageProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const params = await searchParams;
  const authClient = await createSupabaseServerClient();
  const { data: { user } } = await authClient.auth.getUser();
  const isLoggedIn = !!user;
  const subject = params.subject;
  const grade = params.grade;
  const type = params.type;
  const tier = params.tier;
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  let query = supabase
    .from("content")
    .select(
      "id, title, description, subject, grade, type, tier, thumbnail_url, downloads, created_at",
      { count: "exact" }
    );

  if (subject) query = query.eq("subject", subject);
  if (grade) query = query.eq("grade", grade);
  if (type) query = query.eq("type", type);
  if (tier) query = query.eq("tier", tier);

  const { data: items, count } = await query
    .order("downloads", { ascending: false })
    .range(offset, offset + limit - 1);

  const totalPages = Math.ceil((count || 0) / limit);
  const contentItems = (items || []) as Content[];

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            KruAI
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/pricing"
              className="text-gray-600 hover:text-gray-900 text-sm"
            >
              ราคา
            </Link>
            {isLoggedIn && (
              <Link
                href="/dashboard"
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                แดชบอร์ด
              </Link>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold mb-2">คลังสื่อการสอน</h1>
        <p className="text-gray-600 mb-6">
          สื่อสำเร็จรูปพร้อมใช้ ดาวน์โหลดได้เลย
        </p>

        {/* Filters */}
        <LibraryFilters />

        {/* Results */}
        <div className="mt-6">
          {contentItems.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-gray-300 rounded-xl">
              <p className="text-gray-500">ไม่พบสื่อที่ตรงกับเงื่อนไข</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-4">
                พบ {count} รายการ
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {contentItems.map((item) => (
                  <ContentCard
                    key={item.id}
                    id={item.id}
                    title={item.title}
                    subject={item.subject}
                    grade={item.grade}
                    type={item.type}
                    tier={item.tier}
                    downloads={item.downloads}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex justify-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (p) => {
                      const params = new URLSearchParams();
                      if (subject) params.set("subject", subject);
                      if (grade) params.set("grade", grade);
                      if (type) params.set("type", type);
                      if (tier) params.set("tier", tier);
                      params.set("page", p.toString());

                      return (
                        <Link
                          key={p}
                          href={`/library?${params.toString()}`}
                          className={`px-3 py-1 rounded text-sm ${
                            p === page
                              ? "bg-primary text-white"
                              : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          {p}
                        </Link>
                      );
                    }
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
