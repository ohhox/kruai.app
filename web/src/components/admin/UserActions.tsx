"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface UserActionsProps {
  userId: string;
  currentPlan: string;
}

export default function UserActions({ userId, currentPlan }: UserActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function changePlan(plan: string) {
    if (plan === currentPlan) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "เกิดข้อผิดพลาด");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function resetQuota() {
    if (!confirm("รีเซ็ตโควต้าของผู้ใช้นี้?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/reset-quota`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "เกิดข้อผิดพลาด");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={currentPlan}
        onChange={(e) => changePlan(e.target.value)}
        disabled={loading}
        className="text-xs border border-gray-300 rounded px-2 py-1"
      >
        <option value="free">free</option>
        <option value="pro">pro</option>
        <option value="school">school</option>
      </select>
      <button
        onClick={resetQuota}
        disabled={loading}
        className="text-xs text-blue-600 hover:underline disabled:opacity-50"
      >
        รีเซ็ตโควต้า
      </button>
    </div>
  );
}
