"use client";

import { useMemo, useState } from "react";
import { computeAfterFixesScore, computeScore } from "@/lib/vastu/scoring";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";
import { ScoreDial } from "./ScoreDial";

type PlanItem = {
  key: string; // `${ruleId}:${fixId}`
  ruleId: string;
  element: string;
  fixId: string;
  level: number;
  textEn: string;
  textHi: string;
  renterSafe: boolean;
  impact: number; // points x roomWeight x restorePercent
};

export function WeekendActionPlan({
  reportSlug,
  firedRules,
  initialSelected,
  rentedMode,
  readOnly = false,
  isPrint = false,
  lang,
}: {
  reportSlug: string;
  firedRules: FiredRuleSnapshot[];
  initialSelected: string[];
  rentedMode: boolean;
  /** Family-share view: shows the same ticks, but can't change them (no PATCH is ever sent). */
  readOnly?: boolean;
  /** The PDF job snapshots the page once, right after load — this skips the
   * score dial's count-up animation so the PDF never bakes in a mid-animation number. */
  isPrint?: boolean;
  /** The report's own resolved display language (ReportContent's `lang`) —
   * NOT the site-wide language toggle. A report's content, this section
   * included, always matches how the report itself was generated/requested,
   * independent of whatever a visitor has the rest of the site set to. A
   * Hindi PDF rendered this in English before this was threaded through,
   * since a cookie-less print job always falls back to the site default. */
  lang: "en" | "hi";
}) {
  const baseScore = computeScore(firedRules);

  const items: PlanItem[] = useMemo(() => {
    const list: PlanItem[] = [];
    for (const rule of firedRules) {
      for (const fix of rule.fixes) {
        if (rentedMode && !fix.renterSafe) continue; // §4 rented mode: level-4 / non-renter-safe fixes hidden
        list.push({
          key: `${rule.ruleId}:${fix.id}`,
          ruleId: rule.ruleId,
          element: rule.element,
          fixId: fix.id,
          level: fix.level,
          textEn: fix.textEn,
          textHi: fix.textHi,
          renterSafe: fix.renterSafe,
          impact: (rule.points * rule.roomWeight * fix.restorePercent) / fix.level, // impact ÷ effort
        });
      }
    }
    return list.sort((a, b) => b.impact - a.impact);
  }, [firedRules, rentedMode]);

  // `initialSelected` (and everything persisted via PATCH .../fixes) is bare
  // fix ids, but `checked`/`item.key` use "ruleId:fixId" composite keys (a
  // fix id alone can repeat across rules) — translate on the way in, or a
  // reloaded report silently shows every box unticked and the score reset.
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(items.filter((item) => initialSelected.includes(item.fixId)).map((item) => item.key))
  );

  const liveScore = useMemo(() => {
    const selectedFixIds = new Set(Array.from(checked).map((k) => k.split(":")[1]));
    return computeAfterFixesScore(firedRules, selectedFixIds);
  }, [checked, firedRules]);

  async function toggle(key: string) {
    if (readOnly) return;
    const next = new Set(checked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setChecked(next);
    await fetch(`/api/reports/${reportSlug}/fixes`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedFixes: Array.from(next).map((k) => k.split(":")[1]) }),
    }).catch(() => {});
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-center gap-4">
        <ScoreDial score={liveScore} size={120} ringColor="var(--good)" disableAnimation={isPrint} />
        <p className="max-w-[180px] text-sm text-ink-soft">
          {lang === "hi" ? "हर टिक के साथ स्कोर बढ़ता है" : "Your score rises with every fix you tick"}
          {liveScore > baseScore ? ` (+${liveScore - baseScore})` : ""}
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.key}>
            <label className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-gold/30 bg-surface p-3 text-[15px]">
              <input
                type="checkbox"
                className="mt-1"
                checked={checked.has(item.key)}
                disabled={readOnly}
                onChange={() => toggle(item.key)}
              />
              <span>
                <span className="mr-2 font-medium capitalize">{item.element.replace(/_/g, " ")}:</span>
                {lang === "hi" ? item.textHi : item.textEn}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
