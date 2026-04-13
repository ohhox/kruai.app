"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";

interface JobDetail {
  id: string;
  user_id: string;
  status: string;
  subject: string;
  grade: string;
  unit: string;
  agent_session_id: string | null;
  raw_content_json: Record<string, unknown> | null;
  raw_media_json: Record<string, unknown> | null;
  file_docx: string | null;
  file_pptx: string | null;
  file_pdf_worksheet: string | null;
  file_pdf_quiz: string | null;
  file_png_infographic: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

const statusColors: Record<string, string> = {
  queued: "bg-gray-100 text-gray-600",
  processing: "bg-yellow-100 text-yellow-700",
  done: "bg-green-100 text-green-700",
  partial: "bg-orange-100 text-orange-700",
  failed: "bg-red-100 text-red-700",
};

function JsonViewer({
  title,
  data,
  defaultOpen = false,
}: {
  title: string;
  data: Record<string, unknown>;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const jsonStr = JSON.stringify(data, null, 2);
  const isRawText = "_raw_text" in data;

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          {isRawText && (
            <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded">
              raw text (parse fail)
            </span>
          )}
          <span className="text-xs text-gray-400">
            {(jsonStr.length / 1024).toFixed(1)} KB
          </span>
        </div>
        <span className="text-gray-400 text-sm">{open ? "▼" : "▶"}</span>
      </button>
      {open && (
        <pre className="p-4 text-xs overflow-x-auto max-h-[600px] overflow-y-auto bg-white font-mono leading-relaxed">
          {jsonStr}
        </pre>
      )}
    </div>
  );
}

// Next.js 16 async params: ใช้ React.use() ใน client component
// Source: https://nextjs.org/docs/app/building-your-application/routing/dynamic-routes#in-client-components
export default function AdminJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/jobs/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setJob(data.job || data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  async function retryJob() {
    setRetrying(true);
    try {
      const res = await fetch(`/api/admin/jobs/${id}/retry`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await fetch(`/api/admin/jobs/${id}`).then((r) => r.json());
        setJob(data.job || data);
      } else {
        const data = await res.json();
        alert(data.error || "เกิดข้อผิดพลาด");
      }
    } finally {
      setRetrying(false);
    }
  }

  if (loading) {
    return <p className="text-gray-500">กำลังโหลด...</p>;
  }

  if (!job) {
    return <p className="text-red-500">ไม่พบ job นี้</p>;
  }

  const files = [
    { key: "docx", label: "DOCX", value: job.file_docx },
    { key: "pptx", label: "PPTX", value: job.file_pptx },
    { key: "pdfWorksheet", label: "PDF ใบงาน", value: job.file_pdf_worksheet },
    { key: "pdfQuiz", label: "PDF แบบทดสอบ", value: job.file_pdf_quiz },
    { key: "pngInfographic", label: "Infographic", value: job.file_png_infographic },
  ];

  return (
    <div>
      <Link
        href="/admin/jobs"
        className="text-sm text-gray-500 hover:underline"
      >
        &larr; กลับ
      </Link>

      <div className="flex items-center gap-4 mt-4 mb-6">
        <h1 className="text-2xl font-bold">Job Detail</h1>
        <span
          className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[job.status] ?? ""}`}
        >
          {job.status}
        </span>
        {job.status === "failed" && (
          <button
            onClick={retryJob}
            disabled={retrying}
            className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {retrying ? "กำลังลองใหม่..." : "ลองใหม่"}
          </button>
        )}
      </div>

      {/* ข้อมูลทั้งหมดจากตาราง */}
      <div className="border border-gray-200 rounded-xl overflow-hidden mb-6">
        <table className="w-full text-sm">
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium w-44">
                ID
              </td>
              <td className="px-4 py-2.5 font-mono text-xs">{job.id}</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                User ID
              </td>
              <td className="px-4 py-2.5 font-mono text-xs">
                <Link
                  href={`/admin/users/${job.user_id}`}
                  className="text-blue-600 hover:underline"
                >
                  {job.user_id}
                </Link>
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                Status
              </td>
              <td className="px-4 py-2.5">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[job.status] ?? ""}`}
                >
                  {job.status}
                </span>
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                วิชา
              </td>
              <td className="px-4 py-2.5">{job.subject}</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                ระดับชั้น
              </td>
              <td className="px-4 py-2.5">{job.grade}</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                หน่วย
              </td>
              <td className="px-4 py-2.5">{job.unit}</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                Agent Session
              </td>
              <td className="px-4 py-2.5 font-mono text-xs text-gray-500">
                {job.agent_session_id || "-"}
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                Raw Content
              </td>
              <td className="px-4 py-2.5">
                {job.raw_content_json ? (
                  <span className="text-green-600 font-medium">
                    มี ({(JSON.stringify(job.raw_content_json).length / 1024).toFixed(1)} KB)
                  </span>
                ) : (
                  <span className="text-gray-400">ไม่มี</span>
                )}
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                Raw Media
              </td>
              <td className="px-4 py-2.5">
                {job.raw_media_json ? (
                  <span className="text-green-600 font-medium">
                    มี ({(JSON.stringify(job.raw_media_json).length / 1024).toFixed(1)} KB)
                  </span>
                ) : (
                  <span className="text-gray-400">ไม่มี</span>
                )}
              </td>
            </tr>
            {files.map((f) => (
              <tr key={f.key} className="border-b border-gray-100">
                <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                  {f.label}
                </td>
                <td className="px-4 py-2.5">
                  {f.value ? (
                    <a
                      href={`/api/jobs/${job.id}/download?file=${f.key}`}
                      download
                      className="font-mono text-xs text-blue-600 hover:underline"
                    >
                      {f.value} ↓
                    </a>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                Error
              </td>
              <td className="px-4 py-2.5">
                {job.error ? (
                  <span className="text-red-600 text-xs">{job.error}</span>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                สร้างเมื่อ
              </td>
              <td className="px-4 py-2.5">
                {new Date(job.created_at).toLocaleString("th-TH")}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2.5 bg-gray-50 text-gray-500 font-medium">
                เสร็จเมื่อ
              </td>
              <td className="px-4 py-2.5">
                {job.completed_at
                  ? new Date(job.completed_at).toLocaleString("th-TH")
                  : "-"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Raw JSON viewers */}
      <div className="space-y-4">
        {job.raw_content_json && (
          <JsonViewer
            title="Raw Content JSON (AI Response)"
            data={job.raw_content_json}
          />
        )}
        {job.raw_media_json && (
          <JsonViewer
            title="Raw Media JSON (AI Response)"
            data={job.raw_media_json}
          />
        )}
      </div>
    </div>
  );
}
