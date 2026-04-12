import Link from "next/link";
import GenerateForm from "@/components/GenerateForm";

export default function GeneratePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-primary">
            KruAI
          </Link>
          <form action="/auth/logout" method="POST">
            <button
              type="submit"
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              ออกจากระบบ
            </button>
          </form>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            &larr; กลับแดชบอร์ด
          </Link>
          <h1 className="text-2xl font-bold mt-2">สร้างสื่อการสอนใหม่</h1>
          <p className="text-gray-600 mt-1">
            กรอกข้อมูลด้านล่าง แล้ว AI จะสร้างสื่อครบเซ็ตให้ภายใน 3-5 นาที
          </p>
        </div>

        <GenerateForm />
      </main>
    </div>
  );
}
