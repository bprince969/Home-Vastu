/**
 * One small line-icon per rule `element` / room `type` string, so issue
 * cards and the room guides read at a glance instead of as a wall of text.
 * Unmapped keys (new room types, future rule elements) fall back to a
 * generic compass glyph rather than breaking.
 */
const PATHS: Record<string, string> = {
  kitchen: "M4 3h16M6 3v4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3M7 9v12M17 9v12M4 21h16",
  stove: "M7 21h10M9 21v-4a3 3 0 0 1 6 0v4M12 3v4M9 7h6l-1 3H10z",
  main_door: "M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M5 21h12M16 21V3l4 1.5V21",
  master_bedroom: "M3 18v-5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v5M3 18h18M3 18v2M21 18v2M6 10V7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3",
  bedroom: "M3 18v-5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v5M3 18h18M3 18v2M21 18v2",
  toilet: "M7 3h7v6a3.5 3.5 0 0 1-7 0zM7 9v12M14 9v3M5 21h11",
  puja: "M12 3c1.5 2 2 3.5 2 5a2 2 0 1 1-4 0c0-1.5.5-3 2-5zM8 13a4 4 0 0 1 8 0v8H8z M5 21h14",
  living: "M4 13a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3H4zM4 16v4M20 16v4M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3",
  staircase: "M4 20v-4h4v-4h4v-4h4V4h4",
  centre: "M12 3v18M3 12h18M12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5z",
  corner_cut: "M4 20 20 20 20 4Q10 4 4 14z",
  corner_extension: "M4 4h10a6 6 0 0 1 6 6v10H4z",
  balcony: "M3 10h18M5 10v10M19 10v10M5 20h14M8 13v4M12 13v4M16 13v4",
  slope: "M3 20 15 8l3 3 3-3M3 20h18",
  dining: "M12 2v8M9 4v4a1 1 0 0 0 1 1M15 4v4a1 1 0 0 0-1 1M12 10v12M7 20h10",
  study: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z M8 7h8M8 11h8",
  store: "M3 7l2-4h14l2 4M3 7v13h18V7M3 7h18M9 11v4h6v-4",
  garage: "M3 21V10l9-6 9 6v11M3 21h18M8 21v-6h8v6",
  cash_counter: "M3 7h18v11H3zM3 11h18M7 15h4M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  owner_seat: "M6 20v-6a6 6 0 0 1 12 0v6M4 20h16M8 20v2M16 20v2",
  stock_area: "M3 8l9-5 9 5-9 5zM3 8v9l9 5 9-5V8M12 13v9",
  reception: "M3 20V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11M3 20h18M7 20v-5h4v5",
  cabin: "M3 21V9l9-6 9 6v12M9 21v-6h6v6M3 21h18",
  slope_corner: "M4 4h16v16H4z",
};

const DEFAULT_PATH = "M12 2a10 10 0 1 0 .001 20.001A10 10 0 0 0 12 2zm0 4l2.2 4.8L19 13l-4.8 2.2L12 20l-2.2-4.8L5 13l4.8-2.2z";

function normalize(key: string): string {
  if (key.startsWith("corner_")) return key.includes("extension") ? "corner_extension" : "corner_cut";
  return key;
}

export function ElementIcon({ element, className = "h-5 w-5" }: { element: string; className?: string }) {
  const d = PATHS[normalize(element)] ?? DEFAULT_PATH;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={d} />
    </svg>
  );
}
