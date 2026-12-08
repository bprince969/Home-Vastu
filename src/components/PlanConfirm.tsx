"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { ROOM_TYPES, ROOM_TYPE_LABELS, type Plan, type RoomType } from "@/lib/vastu/plan-schema";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";

const ROOM_COLORS: Record<RoomType, string> = {
  kitchen: "#E8871E",
  bedroom: "#8AA6C1",
  master_bedroom: "#6B8CAE",
  children_bedroom: "#9FB5D1",
  guest_bedroom: "#7FA0C4",
  toilet: "#C9A24B",
  bathroom: "#D4B463",
  puja: "#E7A6B8",
  living: "#2E9E6A",
  store: "#A98467",
  staircase: "#9A8C98",
  balcony: "#7FB3B0",
  dining: "#D98E73",
  study: "#7C98B3",
  garage: "#8D99AE",
  cash_counter: "#D4AB3D",
  owner_seat: "#6B4F8A",
  stock_area: "#8C6B4F",
  reception: "#5FA3A3",
  cabin: "#A3835F",
  unknown: "#B8ADA0",
};

function polygonToSvgPoints(polygon: Plan["rooms"][number]["polygon"]): string {
  return polygon.map((p) => `${p.x},${p.y}`).join(" ");
}

function polygonCentre(polygon: Plan["rooms"][number]["polygon"]) {
  const n = polygon.length;
  return { x: polygon.reduce((s, p) => s + p.x, 0) / n, y: polygon.reduce((s, p) => s + p.y, 0) / n };
}

export function PlanConfirm({
  imageUrl,
  plan,
  onChange,
  onConfirm,
}: {
  imageUrl: string;
  plan: Plan;
  onChange: (plan: Plan) => void;
  onConfirm: () => void;
}) {
  const { lang } = useLanguage();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [placingDoor, setPlacingDoor] = useState(false);

  const mainDoor = plan.doors.find((d) => d.isMainEntrance);
  const selectedRoom = plan.rooms.find((r) => r.id === selectedRoomId) ?? null;

  function setRoomType(roomId: string, type: RoomType) {
    onChange({ ...plan, rooms: plan.rooms.map((r) => (r.id === roomId ? { ...r, type, confidence: 1 } : r)) });
    setSelectedRoomId(null);
  }

  function removeRoom(roomId: string) {
    onChange({ ...plan, rooms: plan.rooms.filter((r) => r.id !== roomId) });
    setSelectedRoomId(null);
  }

  function placeDoorAt(x: number, y: number) {
    const newDoor = { id: `door-${Date.now()}`, position: { x, y }, isMainEntrance: true };
    onChange({ ...plan, doors: [...plan.doors.map((d) => ({ ...d, isMainEntrance: false })), newDoor] });
    setPlacingDoor(false);
  }

  function markMainEntrance(doorId: string) {
    onChange({ ...plan, doors: plan.doors.map((d) => ({ ...d, isMainEntrance: d.id === doorId })) });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full overflow-hidden rounded-[var(--radius-md)] border border-gold/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="Your floor plan" className="block w-full" />
        <svg
          viewBox={`0 0 ${plan.imageSize.w || 1} ${plan.imageSize.h || 1}`}
          className="absolute inset-0 h-full w-full"
          onClick={(e) => {
            if (!placingDoor) return;
            const svg = e.currentTarget;
            const rect = svg.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * plan.imageSize.w;
            const y = ((e.clientY - rect.top) / rect.height) * plan.imageSize.h;
            placeDoorAt(x, y);
          }}
        >
          {plan.rooms.map((room) => {
            const centre = polygonCentre(room.polygon);
            return (
              <g key={room.id} onClick={() => setSelectedRoomId(room.id)} className="cursor-pointer">
                <polygon
                  points={polygonToSvgPoints(room.polygon)}
                  fill={ROOM_COLORS[room.type]}
                  fillOpacity={0.35}
                  stroke={ROOM_COLORS[room.type]}
                  strokeWidth={Math.max(1, plan.imageSize.w / 300)}
                />
                <text
                  x={centre.x}
                  y={centre.y}
                  textAnchor="middle"
                  fontSize={Math.max(12, plan.imageSize.w / 30)}
                  fill="#2B1E16"
                  style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}
                >
                  {lang === "hi" ? ROOM_TYPE_LABELS[room.type].hi : ROOM_TYPE_LABELS[room.type].en}
                </text>
              </g>
            );
          })}
          {plan.doors.map((door) => (
            <g key={door.id} onClick={() => markMainEntrance(door.id)} className="cursor-pointer">
              <circle
                cx={door.position.x}
                cy={door.position.y}
                r={Math.max(8, plan.imageSize.w / 40)}
                fill={door.isMainEntrance ? "var(--saffron)" : "#ffffffaa"}
                stroke="var(--saffron)"
                strokeWidth={2}
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          {mainDoor
            ? lang === "hi"
              ? "मुख्य दरवाज़ा चिह्नित है"
              : "Main entrance marked"
            : lang === "hi"
              ? "मुख्य दरवाज़े पर टैप करें"
              : "Tap your main door"}
        </p>
        <Button type="button" variant={placingDoor ? "primary" : "secondary"} onClick={() => setPlacingDoor((v) => !v)}>
          {placingDoor
            ? lang === "hi"
              ? "दरवाज़ा रखने के लिए प्लान पर टैप करें"
              : "Tap the plan to place it"
            : lang === "hi"
              ? "दरवाज़ा जोड़ें / बदलें"
              : "Add / move door"}
        </Button>
      </div>

      <Button type="button" onClick={onConfirm} disabled={!mainDoor}>
        {lang === "hi" ? "ठीक है, सही है" : "Looks right"}
      </Button>

      <BottomSheet open={!!selectedRoom} onClose={() => setSelectedRoomId(null)}>
        {selectedRoom ? (
          <div className="flex flex-col gap-3">
            <h3 className="font-display text-xl text-ink">{lang === "hi" ? "कमरे का प्रकार चुनें" : "Choose this room's type"}</h3>
            <div className="grid grid-cols-2 gap-2">
              {ROOM_TYPES.filter((t) => t !== "unknown").map((type) => (
                <button
                  key={type}
                  onClick={() => setRoomType(selectedRoom.id, type)}
                  className={`rounded-[var(--radius-sm)] border p-3 text-left text-sm ${
                    selectedRoom.type === type ? "border-saffron bg-saffron/10" : "border-gold/30"
                  }`}
                >
                  {lang === "hi" ? ROOM_TYPE_LABELS[type].hi : ROOM_TYPE_LABELS[type].en}
                </button>
              ))}
            </div>
            <button onClick={() => removeRoom(selectedRoom.id)} className="mt-2 text-sm text-alert underline">
              {lang === "hi" ? "यह कमरा हटाएं" : "Remove this room"}
            </button>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
