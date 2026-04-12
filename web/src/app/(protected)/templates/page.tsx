"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Template } from "@/lib/supabase";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function fetchTemplates() {
    try {
      const res = await fetch("/api/templates");
      if (res.status === 403) {
        setError("ฟีเจอร์นี้สำหรับแผนโรงเรียนเท่านั้น");
        return;
      }
      if (!res.ok) throw new Error("โหลดข้อมูลไม่สำเร็จ");
      const data = await res.json();
      setTemplates(data);
    } catch {
      setError("ไม่สามารถโหลดข้อมูลได้");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTemplates();
  }, []);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploading(true);
    setError("");

    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "อัปโหลดไม่สำเร็จ");
      }

      form.reset();
      fetchTemplates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("ต้องการลบ template นี้?")) return;

    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("ลบไม่สำเร็จ");
      fetchTemplates();
    } catch {
      setError("ไม่สามารถลบได้");
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-primary">
            KruAI
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <Link
          href="/dashboard"
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          &larr; กลับแดชบอร์ด
        </Link>
        <h1 className="text-2xl font-bold mt-2 mb-6">
          Template โรงเรียน
        </h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Upload form */}
        <form
          onSubmit={handleUpload}
          className="border border-gray-200 rounded-xl p-6 mb-8"
        >
          <h2 className="font-semibold mb-4">อัปโหลด Template ใหม่</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ชื่อ Template
              </label>
              <input
                name="name"
                required
                placeholder="เช่น แผนการสอนโรงเรียน..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ประเภท
              </label>
              <select
                name="type"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="lesson_plan">แผนการสอน</option>
                <option value="worksheet">ใบงาน</option>
                <option value="quiz">แบบทดสอบ</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ไฟล์ (.docx)
              </label>
              <input
                name="file"
                type="file"
                required
                accept=".docx,.doc"
                className="w-full text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="mt-4 bg-primary text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover disabled:opacity-50"
          >
            {uploading ? "กำลังอัปโหลด..." : "อัปโหลด"}
          </button>
        </form>

        {/* Template list */}
        {loading ? (
          <p className="text-gray-500">กำลังโหลด...</p>
        ) : templates.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-gray-300 rounded-xl">
            <p className="text-gray-500">ยังไม่มี template</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {templates.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-3"
              >
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-gray-500">
                    {t.type === "lesson_plan"
                      ? "แผนการสอน"
                      : t.type === "worksheet"
                        ? "ใบงาน"
                        : "แบบทดสอบ"}{" "}
                    &middot;{" "}
                    {new Date(t.created_at).toLocaleDateString("th-TH")}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  ลบ
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
