"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RetryJobButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await fetch(`/api/admin/jobs/${jobId}/retry`, { method: "POST" }).catch(() => {});
        router.refresh();
      }}
      className="rounded-full border border-gold/40 bg-white px-3 py-1 text-xs font-medium disabled:opacity-50"
    >
      {loading ? "…" : "Retry"}
    </button>
  );
}
