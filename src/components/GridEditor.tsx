"use client";

import { useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { ROOM_TYPES, ROOM_TYPE_LABELS, type Plan, type RoomType } from "@/lib/vastu/plan-schema";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";

const COLS = 16;
const ROWS = 16;
const CELL_PX = 20;
const GRID_W = COLS * CELL_PX;
const GRID_H = ROWS * CELL_PX;
const SIZES = [
  { label: { en: "Small", hi: "छोटा" }, w: 3, h: 3 },
  { label: { en: "Medium", hi: "मध्यम" }, w: 5, h: 4 },
  { label: { en: "Large", hi: "बड़ा" }, w: 7, h: 6 },
];

type Block = { id: string; type: RoomType; col: number; row: number; w: number; h: number };

function blockToRoom(b: Block): Plan["rooms"][number] {
  const x0 = b.col * CELL_PX;
  const y0 = b.row * CELL_PX;
  const x1 = x0 + b.w * CELL_PX;
  const y1 = y0 + b.h * CELL_PX;
  return {
    id: b.id,
    type: b.type,
    polygon: [
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ],
    confidence: 1,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/**
 * §5.6 Step 1 input method 4 — also the fallback when AI can't read a photo.
 * `allowEmptyRooms` is for §4 plot mode: an empty plot has no rooms, only a
 * boundary and a road-side marker, so "Done" shouldn't require a room block.
 */
export function GridEditor({ onDone, allowEmptyRooms = false }: { onDone: (plan: Plan) => void; allowEmptyRooms?: boolean }) {
  const { lang } = useLanguage();
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [history, setHistory] = useState<Block[][]>([]);
  const [door, setDoor] = useState<{ x: number; y: number } | null>(null);
  const [placingDoor, setPlacingDoor] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const dragRef = useRef<{ id: string; offsetCol: number; offsetRow: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const selected = blocks.find((b) => b.id === selectedId) ?? null;

  function pushHistory() {
    setHistory((h) => [...h, blocks]);
  }

  function undo() {
    setHistory((h) => {
      if (h.length === 0) return h;
      setBlocks(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }

  function addBlock(type: RoomType) {
    pushHistory();
    const size = SIZES[0];
    setBlocks((b) => [
      ...b,
      { id: `block-${Date.now()}`, type, col: clamp(b.length * 2, 0, COLS - size.w), row: 0, w: size.w, h: size.h },
    ]);
  }

  function resizeSelected(size: (typeof SIZES)[number]) {
    if (!selected) return;
    pushHistory();
    setBlocks((bs) =>
      bs.map((b) =>
        b.id === selected.id
          ? { ...b, w: size.w, h: size.h, col: clamp(b.col, 0, COLS - size.w), row: clamp(b.row, 0, ROWS - size.h) }
          : b
      )
    );
  }

  function removeSelected() {
    if (!selected) return;
    pushHistory();
    setBlocks((bs) => bs.filter((b) => b.id !== selected.id));
    setSelectedId(null);
  }

  function pointToGridCell(clientX: number, clientY: number) {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return { col: 0, row: 0 };
    const col = Math.round((clientX - rect.left) / (CELL_PX * zoom));
    const row = Math.round((clientY - rect.top) / (CELL_PX * zoom));
    return { col, row };
  }

  function onPointerDownBlock(e: React.PointerEvent, block: Block) {
    e.stopPropagation();
    const { col, row } = pointToGridCell(e.clientX, e.clientY);
    dragRef.current = { id: block.id, offsetCol: col - block.col, offsetRow: row - block.row };
    pushHistory();
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const { col, row } = pointToGridCell(e.clientX, e.clientY);
    const drag = dragRef.current;
    setBlocks((bs) =>
      bs.map((b) =>
        b.id === drag.id
          ? { ...b, col: clamp(col - drag.offsetCol, 0, COLS - b.w), row: clamp(row - drag.offsetRow, 0, ROWS - b.h) }
          : b
      )
    );
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  function onGridClick(e: React.MouseEvent) {
    if (!placingDoor) return;
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / zoom);
    const y = ((e.clientY - rect.top) / zoom);
    setDoor({ x: clamp(x, 0, GRID_W), y: clamp(y, 0, GRID_H) });
    setPlacingDoor(false);
  }

  function finish() {
    if (!door || (blocks.length === 0 && !allowEmptyRooms)) return;
    const plan: Plan = {
      imageSize: { w: GRID_W, h: GRID_H },
      outline: [
        { x: 0, y: 0 },
        { x: GRID_W, y: 0 },
        { x: GRID_W, y: GRID_H },
        { x: 0, y: GRID_H },
      ],
      rooms: blocks.map(blockToRoom),
      doors: [{ id: "door-1", position: door, isMainEntrance: true }],
      fixtures: [],
    };
    onDone(plan);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink-soft">
        {lang === "hi"
          ? "कमरे जोड़ें, उन्हें खींचें, और मुख्य दरवाज़ा रखें।"
          : "Add rooms, drag them into place, and mark your main door."}
      </p>

      <div className="flex flex-wrap gap-2">
        {ROOM_TYPES.filter((t) => t !== "unknown").map((type) => (
          <button
            key={type}
            onClick={() => addBlock(type)}
            className="rounded-full border border-gold/40 bg-surface px-3 py-1.5 text-sm"
          >
            + {lang === "hi" ? ROOM_TYPE_LABELS[type].hi : ROOM_TYPE_LABELS[type].en}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button onClick={() => setZoom((z) => clamp(z - 0.2, 0.6, 2))} className="rounded-full border border-gold/40 px-3 py-1">
            −
          </button>
          <button onClick={() => setZoom((z) => clamp(z + 0.2, 0.6, 2))} className="rounded-full border border-gold/40 px-3 py-1">
            +
          </button>
          <button onClick={undo} disabled={history.length === 0} className="rounded-full border border-gold/40 px-3 py-1 disabled:opacity-40">
            {lang === "hi" ? "पूर्ववत करें" : "Undo"}
          </button>
        </div>
        <Button type="button" variant={placingDoor ? "primary" : "secondary"} onClick={() => setPlacingDoor((v) => !v)}>
          {placingDoor ? (lang === "hi" ? "टैप करें" : "Tap to place") : lang === "hi" ? "दरवाज़ा रखें" : "Place door"}
        </Button>
      </div>

      <div className="overflow-auto rounded-[var(--radius-md)] border border-gold/30 bg-white p-2">
        <div
          ref={gridRef}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onClick={onGridClick}
          style={{
            width: GRID_W * zoom,
            height: GRID_H * zoom,
            backgroundSize: `${CELL_PX * zoom}px ${CELL_PX * zoom}px`,
            backgroundImage:
              "linear-gradient(to right, rgba(201,162,75,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(201,162,75,0.25) 1px, transparent 1px)",
          }}
          className="relative touch-none"
        >
          {blocks.map((b) => (
            <div
              key={b.id}
              onPointerDown={(e) => onPointerDownBlock(e, b)}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedId(b.id);
              }}
              style={{
                left: b.col * CELL_PX * zoom,
                top: b.row * CELL_PX * zoom,
                width: b.w * CELL_PX * zoom,
                height: b.h * CELL_PX * zoom,
              }}
              className={`absolute flex cursor-grab items-center justify-center rounded-md border-2 text-xs font-medium ${
                selectedId === b.id ? "border-saffron bg-saffron/20" : "border-gold/50 bg-gold/10"
              }`}
            >
              {lang === "hi" ? ROOM_TYPE_LABELS[b.type].hi : ROOM_TYPE_LABELS[b.type].en}
            </div>
          ))}
          {door ? (
            <div
              style={{ left: door.x * zoom - 8, top: door.y * zoom - 8 }}
              className="absolute h-4 w-4 rounded-full border-2 border-saffron bg-saffron"
            />
          ) : null}
        </div>
      </div>

      <Button type="button" onClick={finish} disabled={!door || (blocks.length === 0 && !allowEmptyRooms)}>
        {lang === "hi" ? "हो गया" : "Done"}
      </Button>

      <BottomSheet open={!!selected} onClose={() => setSelectedId(null)}>
        {selected ? (
          <div className="flex flex-col gap-3">
            <h3 className="font-display text-xl text-ink">{lang === "hi" ? "आकार बदलें" : "Resize"}</h3>
            <div className="flex gap-2">
              {SIZES.map((size) => (
                <button
                  key={size.label.en}
                  onClick={() => resizeSelected(size)}
                  className="rounded-full border border-gold/40 px-4 py-2 text-sm"
                >
                  {lang === "hi" ? size.label.hi : size.label.en}
                </button>
              ))}
            </div>
            <button onClick={removeSelected} className="mt-2 text-sm text-alert underline">
              {lang === "hi" ? "यह कमरा हटाएं" : "Remove this room"}
            </button>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
