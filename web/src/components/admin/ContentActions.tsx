"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ContentActionsProps {
  contentId: string;
  currentTier: string;
}

export default function ContentActions({
  contentId,
  currentTier,
}: ContentActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggleTier() {
    const newTier = currentTier === "free" ? "pro" : "free";
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/content/${contentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: newTier }),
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

  async function deleteContent() {
    if (!confirm("ลบสื่อนี้?")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/content/${contentId}`, {
        method: "DELETE",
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
      <button
        onClick={toggleTier}
        disabled={loading}
        className="text-xs text-blue-600 hover:underline disabled:opacity-50"
      >
        {currentTier === "free" ? "→ Pro" : "→ Free"}
      </button>
      <button
        onClick={deleteContent}
        disabled={loading}
        className="text-xs text-red-600 hover:underline disabled:opacity-50"
      >
        ลบ
      </button>
    </div>
  );
}
