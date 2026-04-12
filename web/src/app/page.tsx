import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase";

export default async function LandingPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="border-b border-gray-200 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Link href="/" className="text-2xl font-bold text-primary">
          KruAI
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/library"
            className="text-gray-600 hover:text-gray-900 text-sm"
          >
            คลังสื่อ
          </Link>
          <Link
            href="/pricing"
            className="text-gray-600 hover:text-gray-900 text-sm"
          >
            ราคา
          </Link>
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors"
            >
              แดชบอร์ด
            </Link>
          ) : (
            <Link
              href="/login"
              className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors"
            >
              เข้าสู่ระบบ
            </Link>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          สร้างสื่อการสอน
          <br />
          <span className="text-primary">ด้วย AI ภายใน 3-5 นาที</span>
        </h1>
        <p className="mt-6 text-lg md:text-xl text-gray-600 max-w-2xl mx-auto">
          KruAI ช่วยครูไทยสร้างแผนการสอน สไลด์ ใบงาน แบบทดสอบ
          และอินโฟกราฟิกที่ตรงตามหลักสูตรแกนกลาง สพฐ. ครบในที่เดียว
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          {isLoggedIn ? (
            <Link
              href="/generate"
              className="bg-primary text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-hover transition-colors"
            >
              สร้างสื่อใหม่
            </Link>
          ) : (
            <Link
              href="/login"
              className="bg-primary text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-hover transition-colors"
            >
              เริ่มใช้งานฟรี
            </Link>
          )}
          <Link
            href="/pricing"
            className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-gray-50 transition-colors"
          >
            ดูราคา
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">
          ครบทุกสื่อที่ครูต้องการ
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            {
              title: "แผนการสอน",
              desc: "Word (.docx) ตาม format มาตรฐานโรงเรียน พร้อมตัวชี้วัดจากหลักสูตร สพฐ.",
              icon: "📄",
            },
            {
              title: "สไลด์นำเสนอ",
              desc: "PowerPoint (.pptx) สวยงาม พร้อมเนื้อหาครบถ้วนตามแผนการสอน",
              icon: "📊",
            },
            {
              title: "ใบงาน + แบบฝึกหัด",
              desc: "PDF พร้อมใช้ ออกแบบตามระดับชั้นและเนื้อหาที่สอน",
              icon: "📝",
            },
            {
              title: "แบบทดสอบ + เฉลย",
              desc: "PDF แบบทดสอบพร้อมเฉลยแยก สำหรับวัดผลการเรียนรู้",
              icon: "✅",
            },
            {
              title: "อินโฟกราฟิก",
              desc: "สรุปเนื้อหาเป็นภาพสวยงาม ใช้ประกอบการสอนได้ทันที",
              icon: "🎨",
            },
            {
              title: "ตรงหลักสูตร สพฐ.",
              desc: "AI เข้าใจหลักสูตรแกนกลางไทย ตัวชี้วัด และมาตรฐานการเรียนรู้",
              icon: "🏫",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow"
            >
              <div className="text-3xl mb-3">{feature.icon}</div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-gray-600 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 px-6 py-8 mt-16">
        <div className="max-w-7xl mx-auto text-center text-gray-500 text-sm">
          &copy; {new Date().getFullYear()} KruAI — สร้างสื่อการสอนด้วย AI
          สำหรับครูไทย
        </div>
      </footer>
    </div>
  );
}
