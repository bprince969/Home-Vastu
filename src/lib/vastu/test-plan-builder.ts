import { ZONES_8, type ZoneId8 } from "./geometry";
import type { FixtureType, Plan, RoomType } from "./plan-schema";

const SIZE = 300;
const CENTRE = { x: SIZE / 2, y: SIZE / 2 };
const ROOM_RADIUS = 100; // distance from centre to each placed room's own centre
const ROOM_HALF_SIDE = 35; // keeps each room comfortably inside its 45° sector at ROOM_RADIUS

function zoneAngleDeg(zone: ZoneId8): number {
  return ZONES_8.indexOf(zone) * 45;
}

function pointAtAngle(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTRE.x + Math.sin(rad) * radius, y: CENTRE.y - Math.cos(rad) * radius };
}

function squareAround(centre: { x: number; y: number }, halfSide: number) {
  return [
    { x: centre.x - halfSide, y: centre.y - halfSide },
    { x: centre.x + halfSide, y: centre.y - halfSide },
    { x: centre.x + halfSide, y: centre.y + halfSide },
    { x: centre.x - halfSide, y: centre.y + halfSide },
  ];
}

/**
 * Builds a square 300x300 plan with rooms placed in named zones — a compact
 * stand-in for the brief's §8.3 "20–30 sample plans with expected fired
 * rules and scores". TODO: once real consultant-reviewed rule content
 * replaces the placeholders, migrate these to standalone JSON files under
 * tests/fixtures/plans/ so a non-engineer can add/edit fixtures directly.
 */
export function buildTestPlan(options: {
  rooms: { type: RoomType; zone: ZoneId8; atCentre?: boolean }[];
  doorZone: ZoneId8;
  outline?: { x: number; y: number }[];
  fixtures?: { type: FixtureType; zone: ZoneId8 }[];
}): Plan {
  return {
    imageSize: { w: SIZE, h: SIZE },
    outline: options.outline ?? squareAround(CENTRE, SIZE / 2),
    rooms: options.rooms.map((r, i) => ({
      id: `${r.type}-${i}`,
      type: r.type,
      polygon: squareAround(r.atCentre ? CENTRE : pointAtAngle(zoneAngleDeg(r.zone), ROOM_RADIUS), r.atCentre ? 20 : ROOM_HALF_SIDE),
      confidence: 1,
    })),
    doors: [{ id: "door-1", position: pointAtAngle(zoneAngleDeg(options.doorZone), SIZE / 2 - 5), isMainEntrance: true }],
    fixtures: (options.fixtures ?? []).map((f) => ({
      type: f.type,
      position: pointAtAngle(zoneAngleDeg(f.zone), ROOM_RADIUS),
    })),
  };
}

/** An outline with its NE 100x100 corner cut away, for corner-condition fixtures. */
export function outlineMissingCorner(corner: "NE" | "NW" | "SE" | "SW"): { x: number; y: number }[] {
  const cut = 100;
  switch (corner) {
    case "NE":
      return [
        { x: 0, y: 0 },
        { x: SIZE - cut, y: 0 },
        { x: SIZE - cut, y: cut },
        { x: SIZE, y: cut },
        { x: SIZE, y: SIZE },
        { x: 0, y: SIZE },
      ];
    case "NW":
      return [
        { x: cut, y: 0 },
        { x: SIZE, y: 0 },
        { x: SIZE, y: SIZE },
        { x: 0, y: SIZE },
        { x: 0, y: cut },
        { x: cut, y: cut },
      ];
    case "SE":
      return [
        { x: 0, y: 0 },
        { x: SIZE, y: 0 },
        { x: SIZE, y: SIZE - cut },
        { x: SIZE - cut, y: SIZE - cut },
        { x: SIZE - cut, y: SIZE },
        { x: 0, y: SIZE },
      ];
    case "SW":
      return [
        { x: 0, y: 0 },
        { x: SIZE, y: 0 },
        { x: SIZE, y: SIZE },
        { x: cut, y: SIZE },
        { x: cut, y: SIZE - cut },
        { x: 0, y: SIZE - cut },
      ];
  }
}
