"use client";

import { useRouter, useSearchParams } from "next/navigation";

const SUBJECTS = [
  "ภาษาไทย",
  "คณิตศาสตร์",
  "วิทยาศาสตร์และเทคโนโลยี",
  "สังคมศึกษา ศาสนาและวัฒนธรรม",
  "สุขศึกษาและพลศึกษา",
  "ศิลปะ",
  "การงานอาชีพ",
  "ภาษาอังกฤษ",
];

const GRADES = [
  "ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6",
  "ม.1", "ม.2", "ม.3", "ม.4", "ม.5", "ม.6",
];

const TYPES = [
  { value: "worksheet", label: "ใบงาน" },
  { value: "quiz", label: "แบบทดสอบ" },
  { value: "slide", label: "สไลด์" },
  { value: "infographic", label: "อินโฟกราฟิก" },
];

const TIERS = [
  { value: "free", label: "ฟรี" },
  { value: "pro", label: "Pro" },
];

export default function LibraryFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page"); // reset page on filter change
    router.push(`/library?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-3">
      <select
        value={searchParams.get("subject") || ""}
        onChange={(e) => updateFilter("subject", e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="">ทุกวิชา</option>
        {SUBJECTS.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <select
        value={searchParams.get("grade") || ""}
        onChange={(e) => updateFilter("grade", e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="">ทุกระดับชั้น</option>
        {GRADES.map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>

      <select
        value={searchParams.get("type") || ""}
        onChange={(e) => updateFilter("type", e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="">ทุกประเภท</option>
        {TYPES.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>

      <select
        value={searchParams.get("tier") || ""}
        onChange={(e) => updateFilter("tier", e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="">ฟรี + Pro</option>
        {TIERS.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>
    </div>
  );
}
