"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CAMPAIGNS = [
  { key: "diwali_cleaning" as const, label: "Diwali cleaning checklist" },
  { key: "griha_pravesh" as const, label: "Griha Pravesh checklist" },
];

export function SeasonalCampaignButtons({ sentCounts }: { sentCounts: Record<string, number> }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function send(campaignKey: string) {
    setLoading(campaignKey);
    setResult(null);
    const res = await fetch("/api/admin/seasonal/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignKey }),
    }).catch(() => null);
    setLoading(null);
    if (res?.ok) {
      const data = await res.json();
      setResult(`Sent to ${data.sent} buyer(s).`);
      router.refresh();
    } else {
      setResult("Could not send — try again.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {CAMPAIGNS.map((c) => (
        <div key={c.key} className="flex items-center justify-between rounded-xl border border-gold/20 p-4">
          <div>
            <p className="font-medium">{c.label}</p>
            <p className="text-xs text-ink-soft">Sent to {sentCounts[c.key] ?? 0} buyer(s) so far.</p>
          </div>
          <button
            onClick={() => send(c.key)}
            disabled={loading === c.key}
            className="rounded-full bg-saffron px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {loading === c.key ? "Sending…" : "Send now"}
          </button>
        </div>
      ))}
      {result ? <p className="text-sm text-ink-soft">{result}</p> : null}
    </div>
  );
}
