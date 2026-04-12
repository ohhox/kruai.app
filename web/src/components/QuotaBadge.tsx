"use client";

interface QuotaBadgeProps {
  plan: string;
  quotaUsed: number;
  maxQuota?: number;
}

export default function QuotaBadge({
  plan,
  quotaUsed,
  maxQuota = 5,
}: QuotaBadgeProps) {
  if (plan !== "free") {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        {plan === "pro" ? "Pro" : "โรงเรียน"} — ไม่จำกัด
      </span>
    );
  }

  const remaining = maxQuota - quotaUsed;
  const isLow = remaining <= 1;

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
        isLow
          ? "bg-red-100 text-red-800"
          : "bg-blue-100 text-blue-800"
      }`}
    >
      เหลือ {remaining}/{maxQuota} ชุดเดือนนี้
    </span>
  );
}
