"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { scoreLabel } from "@/lib/vastu/scoring";
import { ScoreDial } from "./ScoreDial";
import { StatusChip } from "./StatusChip";
import { Button } from "./Button";

export type PreviewData = {
  score: number;
  afterFixesScore: number;
  totalIssues: number;
  severityCounts: { major: number; moderate: number; minor: number };
  firstIssue: { element: string; severity: "major" | "moderate" | "minor"; explanationEn: string; explanationHi: string } | null;
  remainingElements: string[];
};

export function ScorePreview({ data, onUnlock }: { data: PreviewData; onUnlock: () => void }) {
  const { lang } = useLanguage();
  const label = scoreLabel(data.score);

  return (
    <div className="flex flex-col items-center gap-6">
      <ScoreDial score={data.score} label={label[lang]} />

      <div className="flex items-center gap-2 rounded-full border border-gold/40 bg-surface px-4 py-2 text-sm text-ink-soft">
        <span aria-hidden>🔒</span>
        {lang === "hi" ? `सुधार के बाद: ${data.afterFixesScore}/100` : `After fixes: ${data.afterFixesScore}/100`}
      </div>

      <p className="text-center text-sm text-ink-soft">
        {lang === "hi"
          ? `${data.severityCounts.major} प्रमुख, ${data.severityCounts.moderate} मध्यम, ${data.severityCounts.minor} मामूली`
          : `${data.severityCounts.major} major, ${data.severityCounts.moderate} moderate, ${data.severityCounts.minor} minor`}
      </p>

      {data.firstIssue ? (
        <div className="w-full rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-lg capitalize text-ink">{data.firstIssue.element.replace(/_/g, " ")}</h3>
            <StatusChip status={data.firstIssue.severity === "major" ? "alert" : "warn"} label={data.firstIssue.severity} />
          </div>
          <p className="text-[15px] text-ink-soft">
            {lang === "hi" ? data.firstIssue.explanationHi : data.firstIssue.explanationEn}
          </p>
        </div>
      ) : (
        <p className="text-center text-ink-soft">
          {lang === "hi" ? "कोई प्रमुख समस्या नहीं मिली।" : "No major issues found."}
        </p>
      )}

      {data.remainingElements.map((element, i) => (
        <div key={i} className="relative w-full overflow-hidden rounded-[var(--radius-md)] border border-gold/30 bg-surface p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-lg capitalize text-ink">{element.replace(/_/g, " ")}</h3>
          </div>
          <p className="select-none text-[15px] text-ink-soft blur-[6px]">
            {lang === "hi"
              ? "यह व्याख्या और इसके आसान सुधार पूरी रिपोर्ट में उपलब्ध हैं।"
              : "This explanation and its easy fixes are in your full report."}
          </p>
        </div>
      ))}

      <Button onClick={onUnlock} className="w-full">
        {lang === "hi" ? "पूरी रिपोर्ट अनलॉक करें" : "Unlock your full report"}
      </Button>
    </div>
  );
}
