"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { ROOM_TYPE_LABELS, type Plan, type RoomType } from "@/lib/vastu/plan-schema";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";
import type { RoomSelection } from "./Home3DModel";

type RoomStatus = "good" | "warn" | "alert";

const STATUS_FILL: Record<RoomStatus, string> = {
  good: "rgba(46,158,106,0.25)",
  warn: "rgba(224,165,38,0.25)",
  alert: "rgba(217,83,79,0.25)",
};
const STATUS_STROKE: Record<RoomStatus, string> = { good: "var(--good)", warn: "var(--warn)", alert: "var(--alert)" };

function roomStatus(roomType: RoomType, fired: FiredRuleSnapshot[], fixesApplied: boolean): RoomStatus {
  if (fixesApplied) return "good";
  const match = fired.find((f) => f.element === roomType);
  if (!match) return "good";
  return match.severity === "major" ? "alert" : "warn";
}

/** §10.5 tier B/C fallback — same taps and status colours as the 3D model, no WebGL. */
export function Flat2DPlan({
  plan,
  firedRules,
  fixesApplied,
  planImageUrl,
  onSelectRoom,
}: {
  plan: Plan;
  firedRules: FiredRuleSnapshot[];
  fixesApplied: boolean;
  planImageUrl?: string | null;
  onSelectRoom: (selection: RoomSelection) => void;
}) {
  const { lang } = useLanguage();

  function select(room: Plan["rooms"][number]) {
    const status = roomStatus(room.type, firedRules, fixesApplied);
    const matched = firedRules.find((f) => f.element === room.type);
    onSelectRoom({
      type: room.type,
      status,
      explanationEn: matched?.explanationEn ?? "No issues found with this room.",
      explanationHi: matched?.explanationHi ?? "इस कमरे में कोई समस्या नहीं मिली।",
    });
  }

  return (
    <div className="relative h-full w-full">
      {planImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={planImageUrl} alt="Your floor plan" className="absolute inset-0 h-full w-full object-contain opacity-40" />
      ) : null}
      <svg viewBox={`0 0 ${plan.imageSize.w || 1} ${plan.imageSize.h || 1}`} className="absolute inset-0 h-full w-full">
        {plan.rooms.map((room) => {
          const status = roomStatus(room.type, firedRules, fixesApplied);
          const points = room.polygon.map((p) => `${p.x},${p.y}`).join(" ");
          const cx = room.polygon.reduce((s, p) => s + p.x, 0) / room.polygon.length;
          const cy = room.polygon.reduce((s, p) => s + p.y, 0) / room.polygon.length;
          return (
            <g key={room.id} onClick={() => select(room)} className="cursor-pointer">
              <polygon points={points} fill={STATUS_FILL[status]} stroke={STATUS_STROKE[status]} strokeWidth={2} />
              <text x={cx} y={cy} textAnchor="middle" fontSize={Math.max(10, plan.imageSize.w / 28)} fill="var(--ink)" style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>
                {lang === "hi" ? ROOM_TYPE_LABELS[room.type].hi : ROOM_TYPE_LABELS[room.type].en}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
