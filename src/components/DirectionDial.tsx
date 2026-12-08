"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const DIRECTIONS_8 = [
  { label: "N", degrees: 0, hi: "उत्तर" },
  { label: "NE", degrees: 45, hi: "उत्तर-पूर्व" },
  { label: "E", degrees: 90, hi: "पूर्व" },
  { label: "SE", degrees: 135, hi: "दक्षिण-पूर्व" },
  { label: "S", degrees: 180, hi: "दक्षिण" },
  { label: "SW", degrees: 225, hi: "दक्षिण-पश्चिम" },
  { label: "W", degrees: 270, hi: "पश्चिम" },
  { label: "NW", degrees: 315, hi: "उत्तर-पश्चिम" },
];

/**
 * Phase 1 uses a manual dial, not the live device compass (that lands in
 * Phase 2 with calibration + instability detection). Styled like the
 * brass-and-glass compass from the design brief, simplified to flat SVG.
 */
export function DirectionDial({ onSelect }: { onSelect: (degrees: number, label: string) => void }) {
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<string | null>(null);
  const size = 260;
  const center = size / 2;
  const radius = size / 2 - 36;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="absolute inset-0">
          <circle cx={center} cy={center} r={radius} fill="var(--surface)" stroke="var(--gold)" strokeWidth={2} />
          <circle cx={center} cy={center} r={radius - 14} fill="none" stroke="var(--gold)" strokeOpacity={0.4} strokeWidth={1} />
        </svg>
        {DIRECTIONS_8.map((d) => {
          const angleRad = ((d.degrees - 90) * Math.PI) / 180;
          // Rounded: an unrounded trig result can differ in its last digit between
          // server and client, which React reports as a (harmless) hydration mismatch.
          const x = Math.round((center + Math.cos(angleRad) * radius) * 1000) / 1000;
          const y = Math.round((center + Math.sin(angleRad) * radius) * 1000) / 1000;
          const isSelected = selected === d.label;
          return (
            <button
              key={d.label}
              type="button"
              onClick={() => {
                setSelected(d.label);
                onSelect(d.degrees, d.label);
              }}
              aria-pressed={isSelected}
              style={{ left: x - 26, top: y - 26 }}
              className={`absolute flex h-[52px] w-[52px] items-center justify-center rounded-full border text-sm font-semibold transition-all ${
                isSelected
                  ? "border-saffron bg-saffron text-white scale-110"
                  : "border-gold/40 bg-bg text-ink hover:border-gold"
              }`}
            >
              {lang === "hi" ? d.hi.slice(0, 2) : d.label}
            </button>
          );
        })}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="font-display text-sm text-ink-soft">{lang === "hi" ? "उत्तर ऊपर" : "N is up"}</span>
        </div>
      </div>
      <p className="max-w-xs text-center text-sm text-ink-soft">
        {lang === "hi"
          ? "दरवाज़े पर खड़े हों, बाहर की ओर मुख करें, और वह दिशा चुनें जिसकी ओर आपका मुख है।"
          : "Stand at the door facing out of the house, and tap the direction you're facing."}
      </p>
    </div>
  );
}
