"use client";

interface ContentCardProps {
  id: string;
  title: string;
  subject: string;
  grade: string;
  type: string;
  tier: "free" | "pro";
  downloads: number;
}

const TYPE_LABELS: Record<string, string> = {
  worksheet: "ใบงาน",
  quiz: "แบบทดสอบ",
  slide: "สไลด์",
  infographic: "อินโฟกราฟิก",
};

export default function ContentCard({
  id,
  title,
  subject,
  grade,
  type,
  tier,
  downloads,
}: ContentCardProps) {
  return (
    <div className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-base line-clamp-2">{title}</h3>
        {tier === "pro" && (
          <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
            Pro
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
          {subject}
        </span>
        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
          {grade}
        </span>
        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
          {TYPE_LABELS[type] || type}
        </span>
      </div>

      <div className="mt-auto pt-4 flex items-center justify-between">
        <span className="text-xs text-gray-400">
          ดาวน์โหลด {downloads.toLocaleString()} ครั้ง
        </span>
        <a
          href={`/api/library/${id}/download`}
          className="text-sm font-medium text-primary hover:text-primary-hover"
        >
          ดาวน์โหลด
        </a>
      </div>
    </div>
  );
}
