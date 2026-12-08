import { describe, expect, it } from "vitest";
import { fireRules, type RuleRow } from "./engine";
import type { Plan } from "./plan-schema";

function rect(x0: number, y0: number, x1: number, y1: number) {
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

const basePlan: Plan = {
  imageSize: { w: 300, h: 300 },
  outline: rect(0, 0, 300, 300),
  rooms: [
    { id: "kitchen-1", type: "kitchen", polygon: rect(20, 20, 80, 80), confidence: 0.9 }, // NW — bad (favoured SE)
    { id: "mbr-1", type: "master_bedroom", polygon: rect(20, 220, 80, 280), confidence: 0.9 }, // SW — good
    { id: "toilet-1", type: "toilet", polygon: rect(220, 20, 280, 80), confidence: 0.9 }, // NE — bad
  ],
  doors: [{ id: "door-1", position: { x: 150, y: 290 }, isMainEntrance: true }], // S — bad (favoured N/E/NE)
};

function rule(overrides: Partial<RuleRow>): RuleRow {
  return {
    id: overrides.id ?? "r",
    element: "x",
    severity: "moderate",
    points: 5,
    roomWeight: 1,
    condition: null,
    explanationEn: "",
    explanationHi: "",
    fixes: [],
    ...overrides,
  };
}

const ALL_ZONES: ("N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW")[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const except = (zones: string[]) => ALL_ZONES.filter((z) => !zones.includes(z));

describe("fireRules — room conditions", () => {
  it("fires when a kitchen is outside the favoured zone", () => {
    const rules = [
      rule({
        id: "kitchen-rule",
        condition: { kind: "room", roomType: "kitchen", zonesAny: except(["SE"]), minOverlap: 0.4 },
      }),
    ];
    const fired = fireRules(basePlan, 0, rules);
    expect(fired.map((f) => f.ruleId)).toContain("kitchen-rule");
  });

  it("does not fire when a room is in its favoured zone", () => {
    const rules = [
      rule({
        id: "mbr-rule",
        condition: { kind: "room", roomType: "master_bedroom", zonesAny: except(["SW"]), minOverlap: 0.4 },
      }),
    ];
    const fired = fireRules(basePlan, 0, rules);
    expect(fired.map((f) => f.ruleId)).not.toContain("mbr-rule");
  });

  it("fires for a specific bad zone (toilet in NE)", () => {
    const rules = [
      rule({ id: "toilet-rule", condition: { kind: "room", roomType: "toilet", zonesAny: ["NE"], minOverlap: 0.4 } }),
    ];
    const fired = fireRules(basePlan, 0, rules);
    expect(fired.map((f) => f.ruleId)).toContain("toilet-rule");
  });

  it("does not fire for a room type that isn't present in the plan", () => {
    const rules = [
      rule({ id: "puja-rule", condition: { kind: "room", roomType: "puja", zonesAny: ALL_ZONES, minOverlap: 0.01 } }),
    ];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
  });
});

describe("fireRules — point (main door) conditions", () => {
  it("fires when the main door is outside its favoured zones", () => {
    const rules = [
      rule({
        id: "door-rule",
        condition: { kind: "point", source: "main_door", zonesAny: except(["N", "E", "NE"]) },
      }),
    ];
    const fired = fireRules(basePlan, 0, rules);
    expect(fired.map((f) => f.ruleId)).toContain("door-rule");
  });

  it("does not fire when the main door is in a favoured zone", () => {
    const rules = [
      rule({ id: "door-rule", condition: { kind: "point", source: "main_door", zonesAny: ["N", "E", "NE"] } }),
    ];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
  });

  it("respects the heading rotation — a door that reads S at heading 0 reads N at heading 180", () => {
    const rules = [rule({ id: "door-rule", condition: { kind: "point", source: "main_door", zonesAny: ["N"] } })];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
    expect(fireRules(basePlan, 180, rules).map((f) => f.ruleId)).toContain("door-rule");
  });
});

describe("fireRules — centre (Brahmasthan) conditions", () => {
  it("fires when a heavy-structure room type sits over the centre", () => {
    const planWithCentreToilet: Plan = {
      ...basePlan,
      rooms: [...basePlan.rooms, { id: "toilet-centre", type: "toilet", polygon: rect(130, 130, 170, 170), confidence: 0.9 }],
    };
    const rules = [
      rule({ id: "centre-rule", condition: { kind: "centre", roomTypesAny: ["toilet", "staircase"], minOverlap: 0.2 } }),
    ];
    expect(fireRules(planWithCentreToilet, 0, rules).map((f) => f.ruleId)).toContain("centre-rule");
  });

  it("does not fire when nothing sits over the centre", () => {
    const rules = [
      rule({ id: "centre-rule", condition: { kind: "centre", roomTypesAny: ["toilet", "staircase"], minOverlap: 0.2 } }),
    ];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
  });
});

describe("fireRules — corner conditions", () => {
  it("fires when a corner is missing", () => {
    const lShapedPlan: Plan = {
      ...basePlan,
      outline: [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
        { x: 200, y: 100 },
        { x: 300, y: 100 },
        { x: 300, y: 300 },
        { x: 0, y: 300 },
      ],
    };
    const rules = [rule({ id: "corner-rule", condition: { kind: "corner", corner: "NE", issueKind: "missing" } })];
    expect(fireRules(lShapedPlan, 0, rules).map((f) => f.ruleId)).toContain("corner-rule");
  });

  it("does not fire for a plain rectangle", () => {
    const rules = [rule({ id: "corner-rule", condition: { kind: "corner", corner: "NE", issueKind: "missing" } })];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
  });

  it("regression: a plain rectangle at a non-90°-multiple heading still has no cut corners", () => {
    // Rotating the outline before measuring it against its own bounding box
    // used to make an ordinary rectangle at, say, a 45°-facing door look
    // like it had all 4 corners cut — a rotation artifact, not a real
    // finding. Corners must be judged on the building's own (unrotated) shape.
    const allCorners = ["NE", "NW", "SE", "SW"] as const;
    const rules = allCorners.map((corner) =>
      rule({ id: `corner-${corner}`, condition: { kind: "corner", corner, issueKind: "missing" } })
    );
    expect(fireRules(basePlan, 45, rules)).toHaveLength(0);
  });
});

describe("fireRules — room_absent conditions", () => {
  it("fires when no room of the type overlaps the zone", () => {
    const rules = [
      rule({ id: "store-absent-rule", condition: { kind: "room_absent", roomType: "store", zone: "SW", minOverlap: 0.3 } }),
    ];
    expect(fireRules(basePlan, 0, rules).map((f) => f.ruleId)).toContain("store-absent-rule");
  });

  it("does not fire when a matching room overlaps the zone", () => {
    const planWithStore: Plan = {
      ...basePlan,
      rooms: [...basePlan.rooms, { id: "store-1", type: "store", polygon: rect(20, 220, 80, 280), confidence: 0.9 }], // SW
    };
    const rules = [
      rule({ id: "store-absent-rule", condition: { kind: "room_absent", roomType: "store", zone: "SW", minOverlap: 0.3 } }),
    ];
    expect(fireRules(planWithStore, 0, rules)).toHaveLength(0);
  });
});

describe("fireRules — point (fixture) conditions", () => {
  it("fires when a fixture of the given type falls in a bad zone", () => {
    const planWithStove: Plan = {
      ...basePlan,
      fixtures: [{ type: "stove", position: { x: 150, y: 10 } }], // N
    };
    const rules = [
      rule({ id: "stove-rule", condition: { kind: "point", source: "fixture", fixtureType: "stove", zonesAny: ["N"] } }),
    ];
    expect(fireRules(planWithStove, 0, rules).map((f) => f.ruleId)).toContain("stove-rule");
  });

  it("ignores a fixture of a different type", () => {
    const planWithSink: Plan = {
      ...basePlan,
      fixtures: [{ type: "sink", position: { x: 150, y: 10 } }], // N
    };
    const rules = [
      rule({ id: "stove-rule", condition: { kind: "point", source: "fixture", fixtureType: "stove", zonesAny: ["N"] } }),
    ];
    expect(fireRules(planWithSink, 0, rules)).toHaveLength(0);
  });
});

describe("fireRules — fixture_proximity conditions", () => {
  it("fires when two fixtures of the given types are close together", () => {
    const planWithCloseFixtures: Plan = {
      ...basePlan,
      fixtures: [
        { type: "sink", position: { x: 100, y: 100 } },
        { type: "stove", position: { x: 110, y: 100 } }, // 10px apart on a 300x300 plan (diagonal ~424px)
      ],
    };
    const rules = [
      rule({
        id: "proximity-rule",
        condition: { kind: "fixture_proximity", fixtureTypeA: "sink", fixtureTypeB: "stove", maxDistanceRatio: 0.15 },
      }),
    ];
    expect(fireRules(planWithCloseFixtures, 0, rules).map((f) => f.ruleId)).toContain("proximity-rule");
  });

  it("does not fire when the fixtures are far apart", () => {
    const planWithFarFixtures: Plan = {
      ...basePlan,
      fixtures: [
        { type: "sink", position: { x: 20, y: 20 } },
        { type: "stove", position: { x: 280, y: 280 } },
      ],
    };
    const rules = [
      rule({
        id: "proximity-rule",
        condition: { kind: "fixture_proximity", fixtureTypeA: "sink", fixtureTypeB: "stove", maxDistanceRatio: 0.15 },
      }),
    ];
    expect(fireRules(planWithFarFixtures, 0, rules)).toHaveLength(0);
  });

  it("does not fire when one of the fixture types is missing", () => {
    const planWithOnlySink: Plan = {
      ...basePlan,
      fixtures: [{ type: "sink", position: { x: 100, y: 100 } }],
    };
    const rules = [
      rule({
        id: "proximity-rule",
        condition: { kind: "fixture_proximity", fixtureTypeA: "sink", fixtureTypeB: "stove", maxDistanceRatio: 0.15 },
      }),
    ];
    expect(fireRules(planWithOnlySink, 0, rules)).toHaveLength(0);
  });
});

describe("fireRules — rules without a condition", () => {
  it("are skipped (stay admin-only)", () => {
    const rules = [rule({ id: "manual-only", condition: null })];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
  });
});

describe("fireRules — slope conditions (§4 plot mode)", () => {
  it("fires when the plot's slope is in a bad zone", () => {
    const rules = [rule({ id: "slope-rule", condition: { kind: "slope", zonesAny: ["S", "SW", "W"] } })];
    expect(fireRules(basePlan, 0, rules, { slopeDegrees: 180 }).map((f) => f.ruleId)).toContain("slope-rule");
  });

  it("does not fire when the slope is in a favoured zone", () => {
    const rules = [rule({ id: "slope-rule", condition: { kind: "slope", zonesAny: ["S", "SW", "W"] } })];
    expect(fireRules(basePlan, 0, rules, { slopeDegrees: 45 })).toHaveLength(0);
  });

  it("never fires when no slope reading was taken (non-plot modes)", () => {
    const rules = [rule({ id: "slope-rule", condition: { kind: "slope", zonesAny: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] } })];
    expect(fireRules(basePlan, 0, rules)).toHaveLength(0);
  });
});
