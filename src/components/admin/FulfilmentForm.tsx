"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { computeAfterFixesScore, computeScore } from "@/lib/vastu/scoring";
import type { Fix, FiredRuleSnapshot } from "@/lib/vastu/types";

type RuleOption = {
  id: string;
  element: string;
  severity: FiredRuleSnapshot["severity"];
  points: number;
  roomWeight: number;
  explanationEn: string;
  fixes: Fix[];
};

export function FulfilmentForm({ orderId, rules, directionLabel }: { orderId: string; rules: RuleOption[]; directionLabel: string | null }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ slug: string; score: number; afterFixesScore: number } | null>(null);

  const firedRules: FiredRuleSnapshot[] = useMemo(
    () =>
      rules
        .filter((r) => selected.has(r.id))
        .map((r) => ({ ruleId: r.id, element: r.element, severity: r.severity, points: r.points, roomWeight: r.roomWeight, explanationEn: r.explanationEn, explanationHi: "", fixes: r.fixes })),
    [rules, selected]
  );
  const score = computeScore(firedRules);
  const afterFixesScore = computeAfterFixesScore(firedRules);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/admin/fulfil/${orderId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruleIds: Array.from(selected), language: "en" }),
    });
    setSubmitting(false);
    if (!res.ok) {
      setError((await res.json()).error ?? "Could not generate report");
      return;
    }
    const data = await res.json();
    setDone(data);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-good/40 bg-good/5 p-6">
        <p className="mb-2 font-medium text-good">Report generated — score {done.score} → {done.afterFixesScore} after fixes.</p>
        <a className="text-saffron underline" href={`/r/${done.slug}`} target="_blank" rel="noreferrer">
          Open report
        </a>
        <button className="ml-4 text-ink-soft underline" onClick={() => router.push("/admin/fulfilment")}>
          Back to queue
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-soft">Main door direction (buyer-reported): <strong>{directionLabel ?? "not set"}</strong></p>

      <div className="flex items-center gap-4 rounded-2xl border border-gold/20 bg-white p-4">
        <span>Live score preview:</span>
        <strong>{score}</strong>
        <span className="text-ink-soft">→</span>
        <strong className="text-good">{afterFixesScore}</strong>
        <span className="text-ink-soft">after fixes</span>
      </div>

      {error ? <p className="text-sm text-alert">{error}</p> : null}

      <div className="flex flex-col gap-2">
        {rules.map((rule) => (
          <label key={rule.id} className="flex items-start gap-3 rounded-xl border border-gold/20 bg-white p-4">
            <input type="checkbox" className="mt-1" checked={selected.has(rule.id)} onChange={() => toggle(rule.id)} />
            <div>
              <p className="font-medium capitalize">
                {rule.element.replace(/_/g, " ")} <span className="text-xs text-ink-soft">({rule.severity}, −{rule.points}×{rule.roomWeight})</span>
              </p>
              <p className="text-sm text-ink-soft">{rule.explanationEn}</p>
            </div>
          </label>
        ))}
      </div>

      <button
        disabled={submitting || selected.size === 0}
        onClick={submit}
        className="self-start rounded-lg bg-saffron px-5 py-2.5 font-medium text-white disabled:opacity-50"
      >
        {submitting ? "Generating…" : "Generate report"}
      </button>
    </div>
  );
}
