"use client";

import dynamic from "next/dynamic";
import { Suspense, useState } from "react";
import { useDeviceTier } from "@/lib/useDeviceTier";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { ROOM_TYPE_LABELS, type Plan } from "@/lib/vastu/plan-schema";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";
import { BottomSheet } from "@/components/BottomSheet";
import { StatusChip } from "@/components/StatusChip";
import { Mandala } from "@/components/Mandala";
import { Flat2DPlan } from "./Flat2DPlan";
import type { RoomSelection } from "./Home3DModel";

// React Three Fiber never ships in the initial bundle — only tier-A devices
// load it, and only after the page is already interactive (§10.5).
const Home3DModel = dynamic(() => import("./Home3DModel"), {
  ssr: false,
  loading: () => <ModelLoading />,
});

function ModelLoading() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3">
      <Mandala size={120} />
      <p className="text-sm text-ink-soft">Loading your 3D home…</p>
    </div>
  );
}

export function Home3DViewer({
  plan,
  firedRules,
  planImageUrl,
}: {
  plan: Plan;
  firedRules: FiredRuleSnapshot[];
  planImageUrl?: string | null;
}) {
  const tier = useDeviceTier();
  const { lang } = useLanguage();
  const [selection, setSelection] = useState<RoomSelection>(null);
  const [fixesApplied, setFixesApplied] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="h-[340px] w-full overflow-hidden rounded-[var(--radius-md)] border border-gold/30 bg-gradient-to-b from-bg to-surface">
        {tier === "A" ? (
          <Suspense fallback={<ModelLoading />}>
            <Home3DModel plan={plan} firedRules={firedRules} fixesApplied={fixesApplied} onSelectRoom={setSelection} />
          </Suspense>
        ) : (
          <Flat2DPlan plan={plan} firedRules={firedRules} fixesApplied={fixesApplied} planImageUrl={planImageUrl} onSelectRoom={setSelection} />
        )}
      </div>

      <button
        onClick={() => setFixesApplied((v) => !v)}
        className="self-center rounded-full border border-gold/40 bg-surface px-4 py-2 text-sm font-medium"
      >
        {fixesApplied
          ? lang === "hi"
            ? "मूल स्थिति दिखाएं"
            : "Show original"
          : lang === "hi"
            ? "सुधार लागू करें"
            : "Apply fixes"}
      </button>

      <BottomSheet open={!!selection} onClose={() => setSelection(null)}>
        {selection ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl capitalize text-ink">
                {lang === "hi" ? ROOM_TYPE_LABELS[selection.type].hi : ROOM_TYPE_LABELS[selection.type].en}
              </h3>
              <StatusChip
                status={selection.status}
                label={selection.status === "good" ? (lang === "hi" ? "ठीक" : "Good") : selection.status === "warn" ? (lang === "hi" ? "ध्यान दें" : "Attention") : lang === "hi" ? "समस्या" : "Issue"}
              />
            </div>
            <p className="text-[15px] text-ink-soft">{lang === "hi" ? selection.explanationHi : selection.explanationEn}</p>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
