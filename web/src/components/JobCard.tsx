"use client";

import Link from "next/link";
import type { Job } from "@/lib/supabase";

const STATUS_MAP: Record<Job["status"], { label: string; color: string }> = {
  queued: { label: "รอคิว", color: "bg-yellow-100 text-yellow-800" },
  processing: { label: "กำลังสร้าง...", color: "bg-blue-100 text-blue-800" },
  done: { label: "เสร็จแล้ว", color: "bg-green-100 text-green-800" },
  partial: { label: "เสร็จบางส่วน", color: "bg-orange-100 text-orange-800" },
  failed: { label: "ผิดพลาด", color: "bg-red-100 text-red-800" },
};

interface JobCardProps {
  job: Job;
}

export default function JobCard({ job }: JobCardProps) {
  const status = STATUS_MAP[job.status];

  return (
    <Link
      href={`/jobs/${job.id}`}
      className="block border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-lg">{job.unit}</h3>
          <p className="text-sm text-gray-500 mt-1">
            {job.subject} — {job.grade}
          </p>
        </div>
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}
        >
          {status.label}
        </span>
      </div>
      <p className="text-xs text-gray-400 mt-3">
        {new Date(job.created_at).toLocaleDateString("th-TH", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </p>
    </Link>
  );
}
