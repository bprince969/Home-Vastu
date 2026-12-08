export type Point = { x: number; y: number };
export type Polygon = Point[];

export type ZoneId8 = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW" | "C";
export type ZoneId16 = ZoneId8 | "NNE" | "ENE" | "ESE" | "SSE" | "SSW" | "WSW" | "WNW" | "NNW";

export const ZONES_8: ZoneId8[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const ZONES_16: ZoneId16[] = [
  "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
];

// ---- Basic polygon math ----------------------------------------------------

/** Shoelace formula. Returns a positive area regardless of winding order. */
export function polygonArea(poly: Polygon): number {
  if (poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function polygonCentroid(poly: Polygon): Point {
  if (poly.length === 0) return { x: 0, y: 0 };
  let areaSum = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const cross = a.x * b.y - b.x * a.y;
    areaSum += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  if (areaSum === 0) {
    // Degenerate (collinear) polygon — fall back to the average of its points.
    const n = poly.length;
    return { x: poly.reduce((s, p) => s + p.x, 0) / n, y: poly.reduce((s, p) => s + p.y, 0) / n };
  }
  const factor = 1 / (3 * areaSum);
  return { x: cx * factor, y: cy * factor };
}

export function boundingRect(poly: Polygon): { minX: number; minY: number; maxX: number; maxY: number } {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

function rectCentre(rect: { minX: number; minY: number; maxX: number; maxY: number }): Point {
  return { x: (rect.minX + rect.maxX) / 2, y: (rect.minY + rect.maxY) / 2 };
}

/**
 * Sutherland–Hodgman: clips `poly` to the half-plane
 * { p | dot(p - linePoint, normal) >= 0 }, i.e. keeps the side `normal` points into.
 */
function clipHalfPlane(poly: Polygon, linePoint: Point, normal: Point): Polygon {
  if (poly.length === 0) return [];
  const inside = (p: Point) => (p.x - linePoint.x) * normal.x + (p.y - linePoint.y) * normal.y >= -1e-9;
  const intersect = (a: Point, b: Point): Point => {
    const da = (a.x - linePoint.x) * normal.x + (a.y - linePoint.y) * normal.y;
    const db = (b.x - linePoint.x) * normal.x + (b.y - linePoint.y) * normal.y;
    const t = da / (da - db);
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  };

  const output: Polygon = [];
  for (let i = 0; i < poly.length; i++) {
    const current = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const currentIn = inside(current);
    const prevIn = inside(prev);
    if (currentIn) {
      if (!prevIn) output.push(intersect(prev, current));
      output.push(current);
    } else if (prevIn) {
      output.push(intersect(prev, current));
    }
  }
  return output;
}

function clipByHalfPlanes(poly: Polygon, planes: { point: Point; normal: Point }[]): Polygon {
  let result = poly;
  for (const plane of planes) {
    result = clipHalfPlane(result, plane.point, plane.normal);
    if (result.length === 0) return [];
  }
  return result;
}

function rectHalfPlanes(rect: { minX: number; minY: number; maxX: number; maxY: number }) {
  return [
    { point: { x: rect.minX, y: 0 }, normal: { x: 1, y: 0 } }, // x >= minX
    { point: { x: rect.maxX, y: 0 }, normal: { x: -1, y: 0 } }, // x <= maxX
    { point: { x: 0, y: rect.minY }, normal: { x: 0, y: 1 } }, // y >= minY
    { point: { x: 0, y: rect.maxY }, normal: { x: 0, y: -1 } }, // y <= maxY
  ];
}

// ---- Rotation to true north ------------------------------------------------

/**
 * Rotates every point in `plan` about its own bounding-rect centre so that
 * true north (given the main door's compass heading) points up (-y).
 * `headingDegrees` is the compass heading read while facing OUT of the main
 * door (§7.2); the image's "up" direction is currently wherever the photo
 * was taken from, so we rotate by `headingDegrees` to correct it.
 */
export function rotateToNorth<T extends { outline: Polygon; rooms: { polygon: Polygon }[] }>(
  plan: T,
  headingDegrees: number
): T {
  const rect = boundingRect(plan.outline);
  const centre = rectCentre(rect);
  const theta = (headingDegrees * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  const rotatePoint = (p: Point): Point => {
    const dx = p.x - centre.x;
    const dy = p.y - centre.y;
    return { x: centre.x + dx * cos - dy * sin, y: centre.y + dx * sin + dy * cos };
  };
  const rotatePoly = (poly: Polygon): Polygon => poly.map(rotatePoint);

  return {
    ...plan,
    outline: rotatePoly(plan.outline),
    rooms: plan.rooms.map((r) => ({ ...r, polygon: rotatePoly(r.polygon) })),
  };
}

/**
 * Same idea as `rotateToNorth` but also rotates door and fixture point
 * positions — used on a full confirmed Plan (§7.1) before scoring.
 */
export function rotatePlanToNorth<
  T extends {
    outline: Polygon;
    rooms: { polygon: Polygon }[];
    doors: { position: Point }[];
    fixtures?: { position: Point }[];
  },
>(plan: T, headingDegrees: number): T {
  const rect = boundingRect(plan.outline);
  const centre = rectCentre(rect);
  const theta = (headingDegrees * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  const rotatePoint = (p: Point): Point => {
    const dx = p.x - centre.x;
    const dy = p.y - centre.y;
    return { x: centre.x + dx * cos - dy * sin, y: centre.y + dx * sin + dy * cos };
  };
  const rotatePoly = (poly: Polygon): Polygon => poly.map(rotatePoint);

  return {
    ...plan,
    outline: rotatePoly(plan.outline),
    rooms: plan.rooms.map((r) => ({ ...r, polygon: rotatePoly(r.polygon) })),
    doors: plan.doors.map((d) => ({ ...d, position: rotatePoint(d.position) })),
    fixtures: plan.fixtures?.map((f) => ({ ...f, position: rotatePoint(f.position) })),
  };
}

/** Rotates a single point about `centre` by `headingDegrees` — same transform `rotatePlanToNorth` applies to every point. */
export function rotatePointAboutCentre(point: Point, centre: Point, headingDegrees: number): Point {
  const theta = (headingDegrees * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const dx = point.x - centre.x;
  const dy = point.y - centre.y;
  return { x: centre.x + dx * cos - dy * sin, y: centre.y + dx * sin + dy * cos };
}

// ---- Brahmasthan (centre) ---------------------------------------------------

/** §7.2: store both conventions — a consultant should confirm which one the rule engine uses. */
export function computeCentre(outline: Polygon): { boundingRectCentre: Point; centroid: Point } {
  return { boundingRectCentre: rectCentre(boundingRect(outline)), centroid: polygonCentroid(outline) };
}

// ---- 8/16-direction sectors from the centre --------------------------------

function sectorHalfPlanes(centre: Point, startDeg: number, endDeg: number): { point: Point; normal: Point }[] {
  // Image space: x right, y DOWN. "Compass angle measured clockwise from
  // north (up)" maps to direction vector (sin(a), -cos(a)).
  const dir = (deg: number): Point => {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.sin(rad), y: -Math.cos(rad) };
  };
  const startDir = dir(startDeg);
  const endDir = dir(endDeg);
  // Keep the side of the start-line that the sector is on (rotate +90°), and
  // the side of the end-line that the sector is on (rotate -90°). Works for
  // sector spans <= 180°, which every 8/16-way sector is.
  return [
    { point: centre, normal: { x: -startDir.y, y: startDir.x } },
    { point: centre, normal: { x: endDir.y, y: -endDir.x } },
  ];
}

const SECTOR_SPAN_8 = 45;
const SECTOR_SPAN_16 = 22.5;

function sectorBounds(zone: string, zones: string[], span: number): { startDeg: number; endDeg: number } {
  const index = zones.indexOf(zone);
  const centreDeg = index * span;
  return { startDeg: centreDeg - span / 2, endDeg: centreDeg + span / 2 };
}

/**
 * Area of `room` that falls inside the compass sector `zone`, as a fraction
 * (0–1) of the room's total area. `centre` should already be in the same
 * (rotated) coordinate space as `room`.
 */
export function roomSectorOverlap(room: Polygon, centre: Point, zone: ZoneId8 | ZoneId16, use16 = false): number {
  const zones = use16 ? ZONES_16 : ZONES_8;
  const span = use16 ? SECTOR_SPAN_16 : SECTOR_SPAN_8;
  const roomArea = polygonArea(room);
  if (roomArea === 0) return 0;

  const { startDeg, endDeg } = sectorBounds(zone, zones, span);
  const planes = sectorHalfPlanes(centre, startDeg, endDeg);
  const clipped = clipByHalfPlanes(room, planes);
  return polygonArea(clipped) / roomArea;
}

/** Which compass sector a single point (e.g. a door or fixture) falls into. */
export function zoneForPoint(point: Point, centre: Point, use16 = false): ZoneId8 | ZoneId16 {
  const dx = point.x - centre.x;
  const dy = point.y - centre.y;
  if (dx === 0 && dy === 0) return "N"; // degenerate — point is exactly at centre
  let angle = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = N, clockwise
  if (angle < 0) angle += 360;

  const zones = use16 ? ZONES_16 : ZONES_8;
  const span = use16 ? SECTOR_SPAN_16 : SECTOR_SPAN_8;
  const index = Math.round(angle / span) % zones.length;
  return zones[index];
}

/** Same sector math as zoneForPoint, but for a bare compass heading (§4 plot mode's road side / ground slope) rather than a point relative to a centre. */
export function zoneForHeading(headingDegrees: number, use16 = false): ZoneId8 | ZoneId16 {
  const normalized = ((headingDegrees % 360) + 360) % 360;
  const zones = use16 ? ZONES_16 : ZONES_8;
  const span = use16 ? SECTOR_SPAN_16 : SECTOR_SPAN_8;
  const index = Math.round(normalized / span) % zones.length;
  return zones[index];
}

/** Every zone a room overlaps, each with its overlap fraction (0–1). Zones below `minOverlap` are omitted. */
export function roomZoneOverlaps(
  room: Polygon,
  centre: Point,
  options: { use16?: boolean; minOverlap?: number } = {}
): { zone: ZoneId8 | ZoneId16; overlap: number }[] {
  const zones = options.use16 ? ZONES_16 : ZONES_8;
  const minOverlap = options.minOverlap ?? 0.01;
  return zones
    .map((zone) => ({ zone, overlap: roomSectorOverlap(room, centre, zone, options.use16) }))
    .filter((z) => z.overlap >= minOverlap);
}

// ---- 3x3 grid (simplified Vastu Purusha Mandala view) ----------------------

export type Grid9Cell = "NW" | "N" | "NE" | "W" | "C" | "E" | "SW" | "S" | "SE";
export const GRID9_CELLS: Grid9Cell[][] = [
  ["NW", "N", "NE"],
  ["W", "C", "E"],
  ["SW", "S", "SE"],
];

function grid9CellRect(outlineRect: { minX: number; minY: number; maxX: number; maxY: number }, cell: Grid9Cell) {
  const w = (outlineRect.maxX - outlineRect.minX) / 3;
  const h = (outlineRect.maxY - outlineRect.minY) / 3;
  const colOf: Record<Grid9Cell, number> = { NW: 0, N: 1, NE: 2, W: 0, C: 1, E: 2, SW: 0, S: 1, SE: 2 };
  const rowOf: Record<Grid9Cell, number> = { NW: 0, N: 0, NE: 0, W: 1, C: 1, E: 1, SW: 2, S: 2, SE: 2 };
  const col = colOf[cell];
  const row = rowOf[cell];
  return {
    minX: outlineRect.minX + col * w,
    maxX: outlineRect.minX + (col + 1) * w,
    minY: outlineRect.minY + row * h,
    maxY: outlineRect.minY + (row + 1) * h,
  };
}

/** Room's overlap fraction (0–1) with one cell of the simplified 3×3 grid. */
export function roomGrid9Overlap(room: Polygon, outline: Polygon, cell: Grid9Cell): number {
  const roomArea = polygonArea(room);
  if (roomArea === 0) return 0;
  const rect = grid9CellRect(boundingRect(outline), cell);
  const clipped = clipByHalfPlanes(room, rectHalfPlanes(rect));
  return polygonArea(clipped) / roomArea;
}

// ---- Missing / extended corners --------------------------------------------

export type CornerFinding = { corner: "NE" | "NW" | "SE" | "SW"; kind: "missing" | "extended"; severity: number };

const CORNERS: Array<{ corner: "NE" | "NW" | "SE" | "SW"; edgeA: Grid9Cell; edgeB: Grid9Cell }> = [
  { corner: "NE", edgeA: "N", edgeB: "E" },
  { corner: "NW", edgeA: "N", edgeB: "W" },
  { corner: "SE", edgeA: "S", edgeB: "E" },
  { corner: "SW", edgeA: "S", edgeB: "W" },
];

/**
 * Compares the outline against its own bounding rectangle, corner by corner.
 * "Missing" (cut) corners are the well-established Vastu check: a corner
 * cell mostly empty relative to the bounding rectangle.
 * "Extended" is a simplification pending consultant review (the source
 * brief doesn't fully specify it): we flag a corner as extended when it is
 * essentially fully built out (unlike a cut corner) while its two adjoining
 * edge-bands are each noticeably less built out — i.e. the footprint flares
 * out specifically at that corner relative to the walls either side of it.
 */
export function findCornerIssues(outline: Polygon, thresholdPercent = 8): CornerFinding[] {
  const threshold = thresholdPercent / 100;
  const findings: CornerFinding[] = [];

  for (const { corner, edgeA, edgeB } of CORNERS) {
    const cellRect = grid9CellRect(boundingRect(outline), corner);
    const cellArea = (cellRect.maxX - cellRect.minX) * (cellRect.maxY - cellRect.minY);
    if (cellArea === 0) continue;

    const coverage = (cell: Grid9Cell) => {
      const rect = grid9CellRect(boundingRect(outline), cell);
      const clipped = clipByHalfPlanes(outline, rectHalfPlanes(rect));
      return polygonArea(clipped) / cellArea;
    };

    const cornerCoverage = coverage(corner);
    if (1 - cornerCoverage >= threshold) {
      findings.push({ corner, kind: "missing", severity: 1 - cornerCoverage });
      continue; // a corner is either missing or extended, not both
    }

    const edgeACoverage = coverage(edgeA);
    const edgeBCoverage = coverage(edgeB);
    const flare = Math.min(cornerCoverage - edgeACoverage, cornerCoverage - edgeBCoverage);
    if (flare >= threshold) {
      findings.push({ corner, kind: "extended", severity: flare });
    }
  }

  return findings;
}
