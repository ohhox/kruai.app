import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase";
import UpgradeButton from "@/components/UpgradeButton";

const PLANS = [
  {
    name: "Free",
    price: "ฟรี",
    period: "",
    features: [
      "5 ชุดต่อเดือน",
      "แผนการสอน (.docx)",
      "ใบงาน + แบบทดสอบ (.pdf)",
      "สไลด์ (.pptx)",
      "อินโฟกราฟิก",
    ],
    cta: "เริ่มใช้งานฟรี",
    stripePlan: null as "pro" | "school" | null,
    highlight: false,
  },
  {
    name: "ครู Pro",
    price: "199",
    period: "บาท/เดือน",
    features: [
      "ไม่จำกัดจำนวนชุด",
      "แผนการสอน (.docx)",
      "ใบงาน + แบบทดสอบ (.pdf)",
      "สไลด์ (.pptx)",
      "อินโฟกราฟิก",
      "สื่อ Premium จากคลัง",
    ],
    cta: "สมัคร Pro",
    stripePlan: "pro" as "pro" | "school" | null,
    highlight: true,
  },
  {
    name: "โรงเรียน",
    price: "2,990",
    period: "บาท/เดือน",
    features: [
      "ครูทั้งโรงเรียนใช้ได้",
      "ไม่จำกัดจำนวนชุด",
      "ทุกสิ่งใน Pro",
      "Custom template โรงเรียน",
      "Dashboard ผู้บริหาร",
    ],
    cta: "ติดต่อเรา",
    stripePlan: "school" as "pro" | "school" | null,
    highlight: false,
  },
];

export default async function PricingPage() {
  const authClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  const isLoggedIn = !!user;

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            KruAI
          </Link>
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              แดชบอร์ด
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              เข้าสู่ระบบ
            </Link>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-16">
        <h1 className="text-3xl md:text-4xl font-bold text-center">ราคา</h1>
        <p className="text-gray-600 text-center mt-3 text-lg">
          เริ่มต้นใช้งานฟรี อัปเกรดเมื่อพร้อม
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`border rounded-2xl p-8 flex flex-col ${
                plan.highlight
                  ? "border-primary ring-2 ring-primary/20 relative"
                  : "border-gray-200"
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-semibold px-3 py-1 rounded-full">
                  แนะนำ
                </span>
              )}
              <h2 className="text-xl font-bold">{plan.name}</h2>
              <div className="mt-4">
                <span className="text-4xl font-bold">{plan.price}</span>
                {plan.period && (
                  <span className="text-gray-500 ml-1">{plan.period}</span>
                )}
              </div>
              <ul className="mt-6 space-y-3 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <span className="text-green-500 mt-0.5">&#10003;</span>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                {isLoggedIn ? (
                  plan.stripePlan ? (
                    <UpgradeButton
                      plan={plan.stripePlan}
                      className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                        plan.highlight
                          ? "bg-primary text-white hover:bg-primary-hover"
                          : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {plan.cta}
                    </UpgradeButton>
                  ) : (
                    <Link
                      href="/generate"
                      className="block w-full py-3 rounded-lg font-semibold text-center transition-colors border border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      {plan.cta}
                    </Link>
                  )
                ) : (
                  <Link
                    href="/login"
                    className={`block w-full py-3 rounded-lg font-semibold text-center transition-colors ${
                      plan.highlight
                        ? "bg-primary text-white hover:bg-primary-hover"
                        : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
