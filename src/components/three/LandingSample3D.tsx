"use client";

import dynamic from "next/dynamic";
import { Suspense, useState } from "react";
import { useDeviceTier } from "@/lib/useDeviceTier";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Mandala } from "@/components/Mandala";
import { StatusChip } from "@/components/StatusChip";
import { SamplePlan } from "@/components/SamplePlan";
import { LANDING_SAMPLE_PLAN, LANDING_SAMPLE_FIRED_RULES } from "./landing-sample-data";
import type { RoomSelection } from "./Home3DModel";

const Home3DModel = dynamic(() => import("./Home3DModel"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full flex-col items-center justify-center gap-2">
      <Mandala size={100} />
    </div>
  ),
});

/** §10.4 — the landing hero's interactive sample, tier A gets the real 3D model. */
export function LandingSample3D() {
  const tier = useDeviceTier();
  const { lang } = useLanguage();
  const [selection, setSelection] = useState<RoomSelection>(null);

  if (tier !== "A") return <SamplePlan />;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-[220px] w-[280px] overflow-hidden rounded-[var(--radius-md)]">
        <Suspense fallback={null}>
          <Home3DModel plan={LANDING_SAMPLE_PLAN} firedRules={LANDING_SAMPLE_FIRED_RULES} fixesApplied={false} onSelectRoom={setSelection} />
        </Suspense>
      </div>
      {selection ? (
        <div className="flex max-w-xs flex-col items-center gap-2 text-center">
          <StatusChip
            status={selection.status}
            label={selection.status === "good" ? (lang === "hi" ? "ठीक" : "Good") : lang === "hi" ? "ध्यान दें" : "Needs attention"}
          />
          <p className="text-sm text-ink-soft">{lang === "hi" ? selection.explanationHi : selection.explanationEn}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-soft">{lang === "hi" ? "घुमाएं और किसी कमरे पर टैप करें" : "Rotate it and tap a room"}</p>
      )}
    </div>
  );
}
