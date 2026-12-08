import {
  boundingRect,
  findCornerIssues,
  roomGrid9Overlap,
  roomZoneOverlaps,
  rotatePlanToNorth,
  rotatePointAboutCentre,
  zoneForHeading,
  zoneForPoint,
  type CornerFinding,
  type ZoneId8,
} from "./geometry";
import type { RuleCondition } from "./condition-schema";
import type { Plan } from "./plan-schema";
import type { Fix, FiredRuleSnapshot, RuleSeverity } from "./types";

export type RuleRow = {
  id: string;
  element: string;
  severity: RuleSeverity;
  points: number;
  roomWeight: number;
  condition: RuleCondition | null;
  explanationEn: string;
  explanationHi: string;
  fixes: Fix[];
};

/**
 * Evaluates every rule with a `condition` against a confirmed Plan + main
 * door heading. Rules the condition schema doesn't cover yet (`condition:
 * null`) are skipped here — those stay admin-only, same as Phase 1.
 *
 * `slopeDegrees` is §4 plot mode's ground-slope reading (a second, separate
 * compass reading, not part of the Plan) — omitted (and "slope" conditions
 * never fire) outside plot mode.
 */
export function fireRules(
  plan: Plan,
  headingDegrees: number,
  rules: RuleRow[],
  options: { slopeDegrees?: number } = {}
): FiredRuleSnapshot[] {
  const rotated = rotatePlanToNorth(plan, headingDegrees);
  // Angle math (rooms, doors, fixtures) uses the outline's own bounding-rect
  // centre, not the raw image centre — the plan photo is rarely centred in
  // its frame.
  const outlineCentre = boundingRectCentre(rotated.outline);

  // Missing/extended corners are a property of the building's own shape, so
  // they're computed on the UNROTATED outline (rotating a rectangle first
  // and then taking its bounding box would make an ordinary home at, say, a
  // 45°-facing door look like it has 4 cut corners — a rotation artifact,
  // not a real finding). Only the compass label (which corner is "NE" etc)
  // needs the heading.
  const cornerIssues = cornerIssuesWithCompassLabels(plan.outline, headingDegrees);

  const fired: FiredRuleSnapshot[] = [];

  for (const rule of rules) {
    if (!rule.condition) continue;
    if (conditionMatches(rule.condition, rotated, outlineCentre, cornerIssues, options.slopeDegrees)) {
      fired.push({
        ruleId: rule.id,
        element: rule.element,
        severity: rule.severity,
        points: rule.points,
        roomWeight: rule.roomWeight,
        explanationEn: rule.explanationEn,
        explanationHi: rule.explanationHi,
        fixes: rule.fixes,
      });
    }
  }

  return fired;
}

function boundingRectCentre(outline: Plan["outline"]): { x: number; y: number } {
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

const DIAGONAL_CORNERS: { name: "NE" | "SE" | "SW" | "NW"; bearing: number }[] = [
  { name: "NE", bearing: 45 },
  { name: "SE", bearing: 135 },
  { name: "SW", bearing: 225 },
  { name: "NW", bearing: 315 },
];

function nearestDiagonalCorner(bearingDegrees: number): "NE" | "SE" | "SW" | "NW" {
  const normalized = ((bearingDegrees % 360) + 360) % 360;
  let best = DIAGONAL_CORNERS[0];
  let bestDelta = Infinity;
  for (const corner of DIAGONAL_CORNERS) {
    const delta = Math.min(Math.abs(normalized - corner.bearing), 360 - Math.abs(normalized - corner.bearing));
    if (delta < bestDelta) {
      bestDelta = delta;
      best = corner;
    }
  }
  return best.name;
}

/**
 * Finds missing/extended corners on the building's own (unrotated) outline,
 * then relabels each one with the compass corner it actually faces once the
 * main door's heading is accounted for.
 */
function cornerIssuesWithCompassLabels(
  outline: Plan["outline"],
  headingDegrees: number
): (CornerFinding & { corner: "NE" | "SE" | "SW" | "NW" })[] {
  const findings = findCornerIssues(outline);
  if (findings.length === 0) return [];

  const rect = boundingRect(outline);
  const centre = { x: (rect.minX + rect.maxX) / 2, y: (rect.minY + rect.maxY) / 2 };
  const localCornerPoint: Record<"NE" | "SE" | "SW" | "NW", { x: number; y: number }> = {
    NE: { x: rect.maxX, y: rect.minY },
    NW: { x: rect.minX, y: rect.minY },
    SE: { x: rect.maxX, y: rect.maxY },
    SW: { x: rect.minX, y: rect.maxY },
  };

  return findings.map((finding) => {
    const localPoint = localCornerPoint[finding.corner];
    const rotatedPoint = rotatePointAboutCentre(localPoint, centre, headingDegrees);
    const dx = rotatedPoint.x - centre.x;
    const dy = rotatedPoint.y - centre.y;
    const bearing = (Math.atan2(dx, -dy) * 180) / Math.PI;
    return { ...finding, corner: nearestDiagonalCorner(bearing) };
  });
}

function conditionMatches(
  condition: RuleCondition,
  plan: Plan,
  centre: { x: number; y: number },
  cornerIssues: (CornerFinding & { corner: "NE" | "SE" | "SW" | "NW" })[],
  slopeDegrees?: number
): boolean {
  switch (condition.kind) {
    case "room": {
      return plan.rooms.some((room) => {
        if (room.type !== condition.roomType) return false;
        const overlaps = roomZoneOverlaps(room.polygon, centre, { minOverlap: condition.minOverlap });
        return overlaps.some((o) => condition.zonesAny.includes(o.zone as ZoneId8));
      });
    }

    case "point": {
      if (condition.source === "main_door") {
        const door = plan.doors.find((d) => d.isMainEntrance);
        if (!door) return false;
        return condition.zonesAny.includes(zoneForPoint(door.position, centre) as ZoneId8);
      }
      // fixture
      return (plan.fixtures ?? []).some((f) => {
        if (condition.fixtureType && f.type !== condition.fixtureType) return false;
        return condition.zonesAny.includes(zoneForPoint(f.position, centre) as ZoneId8);
      });
    }

    case "room_absent": {
      return !plan.rooms.some((room) => {
        if (room.type !== condition.roomType) return false;
        const overlaps = roomZoneOverlaps(room.polygon, centre, { minOverlap: condition.minOverlap });
        return overlaps.some((o) => o.zone === condition.zone);
      });
    }

    case "fixture_proximity": {
      const fixturesA = (plan.fixtures ?? []).filter((f) => f.type === condition.fixtureTypeA);
      const fixturesB = (plan.fixtures ?? []).filter((f) => f.type === condition.fixtureTypeB);
      if (fixturesA.length === 0 || fixturesB.length === 0) return false;
      const rect = boundingRect(plan.outline);
      const diagonal = Math.hypot(rect.maxX - rect.minX, rect.maxY - rect.minY);
      if (diagonal === 0) return false;
      return fixturesA.some((a) =>
        fixturesB.some((b) => Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y) / diagonal <= condition.maxDistanceRatio)
      );
    }

    case "centre": {
      return plan.rooms.some((room) => {
        if (!condition.roomTypesAny.includes(room.type)) return false;
        return roomGrid9Overlap(room.polygon, plan.outline, "C") >= condition.minOverlap;
      });
    }

    case "corner": {
      return cornerIssues.some((c) => c.corner === condition.corner && c.kind === condition.issueKind);
    }

    case "slope": {
      if (slopeDegrees === undefined) return false;
      return condition.zonesAny.includes(zoneForHeading(slopeDegrees) as ZoneId8);
    }

    default:
      return false;
  }
}
