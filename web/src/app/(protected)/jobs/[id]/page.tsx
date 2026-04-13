"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface JobData {
  id: string;
  status: "queued" | "processing" | "done" | "failed";
  subject: string;
  grade: string;
  unit: string;
  error?: string;
  created_at: string;
  completed_at?: string;
  files?: {
    docx?: string;
    pptx?: string;
    pdfWorksheet?: string;
    pdfQuiz?: string;
    pngInfographic?: string;
  };
}

const FILE_LABELS: Record<string, string> = {
  docx: "แผนการสอน (.docx)",
  pptx: "สไลด์ (.pptx)",
  pdfWorksheet: "ใบงาน (.pdf)",
  pdfQuiz: "แบบทดสอบ (.pdf)",
  pngInfographic: "อินโฟกราฟิก (.png)",
};

export default function JobStatusPage() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<JobData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let stopped = false;

    async function fetchJob() {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        if (!res.ok) throw new Error("ไม่พบงานนี้");
        const data = await res.json();
        setJob(data);

        // หยุด poll เมื่อเสร็จหรือ error
        if (data.status === "done" || data.status === "failed") {
          stopped = true;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
        stopped = true;
      }
    }

    fetchJob();
    const interval = setInterval(() => {
      if (stopped) {
        clearInterval(interval);
        return;
      }
      fetchJob();
    }, 3000);

    return () => clearInterval(interval);
  }, [id]);

  return (
    <div className="min-h-screen">
      {/* Header */}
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

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {!job && !error && (
          <div className="mt-8 text-center text-gray-500">กำลังโหลด...</div>
        )}

        {job && (
          <div className="mt-6">
            <h1 className="text-2xl font-bold">{job.unit}</h1>
            <p className="text-gray-500 mt-1">
              {job.subject} — {job.grade}
            </p>

            {/* Status */}
            <div className="mt-8">
              {job.status === "queued" && (
                <StatusCard
                  color="yellow"
                  title="รอคิว"
                  desc="กำลังเตรียมสร้างสื่อ..."
                />
              )}
              {job.status === "processing" && (
                <StatusCard
                  color="blue"
                  title="กำลังสร้างสื่อ"
                  desc="AI กำลังสร้างแผนการสอน สไลด์ ใบงาน และแบบทดสอบ อาจใช้เวลา 3-5 นาที"
                  showSpinner
                />
              )}
              {job.status === "failed" && (
                <StatusCard
                  color="red"
                  title="เกิดข้อผิดพลาด"
                  desc={job.error || "เกิดข้อผิดพลาดในการสร้างสื่อ กรุณาลองใหม่อีกครั้ง"}
                />
              )}
              {job.status === "done" && (
                <div>
                  <StatusCard
                    color="green"
                    title="เสร็จแล้ว!"
                    desc="สื่อการสอนพร้อมดาวน์โหลดแล้ว"
                  />

                  {/* Download buttons */}
                  <div className="mt-6 grid gap-3">
                    {job.files &&
                      Object.entries(job.files).map(
                        ([key, url]) =>
                          url && (
                            <a
                              key={key}
                              href={`/api/jobs/${job.id}/download?file=${key}`}
                              download
                              className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-3 hover:bg-gray-50 transition-colors"
                            >
                              <span className="font-medium">
                                {FILE_LABELS[key] || key}
                              </span>
                              <span className="text-primary text-sm font-medium">
                                ดาวน์โหลด
                              </span>
                            </a>
                          )
                      )}
                  </div>
                </div>
              )}
            </div>

            <p className="text-xs text-gray-400 mt-6">
              สร้างเมื่อ{" "}
              {new Date(job.created_at).toLocaleDateString("th-TH", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

function StatusCard({
  color,
  title,
  desc,
  showSpinner,
}: {
  color: "yellow" | "blue" | "green" | "red";
  title: string;
  desc: string;
  showSpinner?: boolean;
}) {
  const colors = {
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-800",
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    green: "bg-green-50 border-green-200 text-green-800",
    red: "bg-red-50 border-red-200 text-red-800",
  };

  return (
    <div className={`border rounded-xl px-6 py-5 ${colors[color]}`}>
      <div className="flex items-center gap-3">
        {showSpinner && (
          <div className="animate-spin h-5 w-5 border-2 border-current border-t-transparent rounded-full" />
        )}
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <p className="mt-1 text-sm opacity-80">{desc}</p>
    </div>
  );
}
