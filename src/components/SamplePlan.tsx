"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { StatusChip } from "./StatusChip";

type Room = {
  id: string;
  labelEn: string;
  labelHi: string;
  x: number;
  y: number;
  w: number;
  h: number;
  status: "good" | "warn" | "alert";
  noteEn: string;
  noteHi: string;
};

const ROOMS: Room[] = [
  { id: "kitchen", labelEn: "Kitchen", labelHi: "रसोई", x: 10, y: 10, w: 90, h: 70, status: "alert", noteEn: "In the North-West instead of South-East.", noteHi: "दक्षिण-पूर्व के बजाय उत्तर-पश्चिम में है।" },
  { id: "living", labelEn: "Living", labelHi: "लिविंग", x: 100, y: 10, w: 140, h: 70, status: "good", noteEn: "Open and well placed.", noteHi: "खुला और सही स्थान पर है।" },
  { id: "bedroom", labelEn: "Bedroom", labelHi: "बेडरूम", x: 10, y: 80, w: 110, h: 90, status: "good", noteEn: "South-West — traditionally favoured.", noteHi: "दक्षिण-पश्चिम — परंपरागत रूप से शुभ।" },
  { id: "toilet", labelEn: "Toilet", labelHi: "शौचालय", x: 120, y: 80, w: 50, h: 45, status: "warn", noteEn: "Close to the centre — keep it well lit.", noteHi: "केंद्र के पास — इसे रोशन रखें।" },
  { id: "puja", labelEn: "Puja", labelHi: "पूजा", x: 170, y: 80, w: 70, h: 45, status: "good", noteEn: "North-East, good morning light.", noteHi: "उत्तर-पूर्व, सुबह की अच्छी रोशनी।" },
  { id: "store", labelEn: "Store", labelHi: "स्टोर", x: 120, y: 125, w: 120, h: 45, status: "warn", noteEn: "Heavy storage near the centre.", noteHi: "केंद्र के पास भारी सामान।" },
];

const statusFill: Record<Room["status"], string> = {
  good: "rgba(46,158,106,0.18)",
  warn: "rgba(224,165,38,0.18)",
  alert: "rgba(217,83,79,0.18)",
};
const statusStroke: Record<Room["status"], string> = {
  good: "var(--good)",
  warn: "var(--warn)",
  alert: "var(--alert)",
};

/** Static, illustrative 2D sample plan for the landing hero — real buyer plans use their own uploaded photo. */
export function SamplePlan() {
  const { lang } = useLanguage();
  const [active, setActive] = useState<Room | null>(null);

  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 250 180" width={320} height={230} role="img" aria-label="Sample floor plan">
        {ROOMS.map((r) => (
          <g key={r.id} onClick={() => setActive(r)} className="cursor-pointer">
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx={6}
              fill={statusFill[r.status]}
              stroke={statusStroke[r.status]}
              strokeWidth={active?.id === r.id ? 2.5 : 1.5}
            />
            <text x={r.x + r.w / 2} y={r.y + r.h / 2} textAnchor="middle" fontSize={9} fill="var(--ink)">
              {lang === "hi" ? r.labelHi : r.labelEn}
            </text>
          </g>
        ))}
      </svg>
      {active ? (
        <div className="flex max-w-xs flex-col items-center gap-2 text-center">
          <StatusChip status={active.status} label={lang === "hi" ? active.labelHi : active.labelEn} />
          <p className="text-sm text-ink-soft">{lang === "hi" ? active.noteHi : active.noteEn}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-soft">{lang === "hi" ? "किसी कमरे पर टैप करें" : "Tap a room to see why"}</p>
      )}
    </div>
  );
}
