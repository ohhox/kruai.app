"use client";

import { useState } from "react";

export default function ResolveButton({ eventId }: { eventId: number }) {
  const [resolved, setResolved] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleResolve() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: "PATCH",
      });
      if (res.ok) {
        setResolved(true);
      }
    } finally {
      setLoading(false);
    }
  }

  if (resolved) {
    return <span className="text-green-600 text-xs font-medium">แก้ไขแล้ว</span>;
  }

  return (
    <button
      onClick={handleResolve}
      disabled={loading}
      className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-2 py-1 rounded disabled:opacity-50"
    >
      {loading ? "..." : "Resolve"}
    </button>
  );
}
