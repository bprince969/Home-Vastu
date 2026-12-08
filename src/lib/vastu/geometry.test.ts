import { describe, expect, it } from "vitest";
import {
  boundingRect,
  computeCentre,
  findCornerIssues,
  polygonArea,
  polygonCentroid,
  roomGrid9Overlap,
  roomSectorOverlap,
  rotateToNorth,
  type Polygon,
} from "./geometry";

const square300: Polygon = [
  { x: 0, y: 0 },
  { x: 300, y: 0 },
  { x: 300, y: 300 },
  { x: 0, y: 300 },
];

describe("polygonArea", () => {
  it("computes a rectangle's area", () => {
    expect(polygonArea(square300)).toBe(90000);
  });

  it("is winding-order independent", () => {
    const reversed = [...square300].reverse();
    expect(polygonArea(reversed)).toBe(90000);
  });
});

describe("polygonCentroid / boundingRect", () => {
  it("centres a square at its middle", () => {
    expect(polygonCentroid(square300)).toEqual({ x: 150, y: 150 });
  });

  it("computes the bounding rect of a square", () => {
    expect(boundingRect(square300)).toEqual({ minX: 0, minY: 0, maxX: 300, maxY: 300 });
  });
});

describe("computeCentre", () => {
  it("agrees for a simple rectangle", () => {
    const { boundingRectCentre, centroid } = computeCentre(square300);
    expect(boundingRectCentre).toEqual({ x: 150, y: 150 });
    expect(centroid.x).toBeCloseTo(150, 5);
    expect(centroid.y).toBeCloseTo(150, 5);
  });
});

describe("rotateToNorth", () => {
  it("rotates a plan 90 degrees about its own centre", () => {
    const plan = { outline: square300, rooms: [{ polygon: square300 }] };
    const rotated = rotateToNorth(plan, 90);
    // (0,0) rotated 90deg clockwise about (150,150) -> (300, 0)
    expect(rotated.outline[0].x).toBeCloseTo(300, 5);
    expect(rotated.outline[0].y).toBeCloseTo(0, 5);
  });

  it("is a no-op at heading 0", () => {
    const plan = { outline: square300, rooms: [] };
    const rotated = rotateToNorth(plan, 0);
    for (let i = 0; i < square300.length; i++) {
      expect(rotated.outline[i].x).toBeCloseTo(square300[i].x, 5);
      expect(rotated.outline[i].y).toBeCloseTo(square300[i].y, 5);
    }
  });
});

describe("roomSectorOverlap", () => {
  const centre = { x: 150, y: 150 };

  it("gives ~1 for a wedge entirely within the N sector (apex at centre, ±20° < 22.5°)", () => {
    const deg = (d: number) => (d * Math.PI) / 180;
    const apex = centre;
    const tip = (angleFromNorth: number) => ({
      x: centre.x + Math.sin(deg(angleFromNorth)) * 140,
      y: centre.y - Math.cos(deg(angleFromNorth)) * 140,
    });
    const wedge: Polygon = [apex, tip(-20), tip(20)];
    expect(roomSectorOverlap(wedge, centre, "N")).toBeCloseTo(1, 2);
    expect(roomSectorOverlap(wedge, centre, "S")).toBeCloseTo(0, 2);
  });

  it("splits a wedge straddling the N/NE border ~50/50", () => {
    const deg = (d: number) => (d * Math.PI) / 180;
    const tip = (angleFromNorth: number) => ({
      x: centre.x + Math.sin(deg(angleFromNorth)) * 140,
      y: centre.y - Math.cos(deg(angleFromNorth)) * 140,
    });
    // N sector is [-22.5, 22.5], NE sector is [22.5, 67.5] — this wedge spans [10, 35], straddling the border.
    const wedge: Polygon = [centre, tip(10), tip(35)];
    const n = roomSectorOverlap(wedge, centre, "N");
    const ne = roomSectorOverlap(wedge, centre, "NE");
    expect(n + ne).toBeCloseTo(1, 2);
    expect(n).toBeGreaterThan(0);
    expect(ne).toBeGreaterThan(0);
  });
});

describe("roomGrid9Overlap", () => {
  it("assigns a room fully inside the NW cell to NW only", () => {
    const room: Polygon = [
      { x: 10, y: 10 },
      { x: 90, y: 10 },
      { x: 90, y: 90 },
      { x: 10, y: 90 },
    ];
    expect(roomGrid9Overlap(room, square300, "NW")).toBeCloseTo(1, 5);
    expect(roomGrid9Overlap(room, square300, "N")).toBeCloseTo(0, 5);
    expect(roomGrid9Overlap(room, square300, "C")).toBeCloseTo(0, 5);
  });

  it("splits a room straddling two cells roughly in proportion", () => {
    // Straddles NW and N cells (column border at x=100), split 50/50 in x.
    const room: Polygon = [
      { x: 50, y: 10 },
      { x: 150, y: 10 },
      { x: 150, y: 90 },
      { x: 50, y: 90 },
    ];
    const nw = roomGrid9Overlap(room, square300, "NW");
    const n = roomGrid9Overlap(room, square300, "N");
    expect(nw).toBeCloseTo(0.5, 2);
    expect(n).toBeCloseTo(0.5, 2);
  });
});

describe("findCornerIssues", () => {
  it("flags a missing NE corner on an L-shaped outline", () => {
    // 300x300 square with the top-right 100x100 corner (NE cell) cut away.
    const lShape: Polygon = [
      { x: 0, y: 0 },
      { x: 200, y: 0 },
      { x: 200, y: 100 },
      { x: 300, y: 100 },
      { x: 300, y: 300 },
      { x: 0, y: 300 },
    ];
    const findings = findCornerIssues(lShape);
    const ne = findings.find((f) => f.corner === "NE");
    expect(ne?.kind).toBe("missing");
    expect(findings.find((f) => f.corner === "NW")).toBeUndefined();
    expect(findings.find((f) => f.corner === "SE")).toBeUndefined();
    expect(findings.find((f) => f.corner === "SW")).toBeUndefined();
  });

  it("reports no findings for a plain rectangle", () => {
    expect(findCornerIssues(square300)).toEqual([]);
  });
});
