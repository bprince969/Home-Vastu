import { describe, expect, it } from "vitest";
import { fireRules } from "./engine";
import { computeAfterFixesScore, computeScore } from "./scoring";
import { placeholderRulesAsRuleRows } from "./placeholder-rules";
import { buildTestPlan, outlineMissingCorner } from "./test-plan-builder";

/**
 * §8.3 — a compact stand-in for the brief's "20–30 sample plans with
 * expected fired rules and scores, run on every rule or geometry change."
 * Each plan is built from the shared buildTestPlan() helper rather than
 * hand-written coordinates, and every expected score below is computed by
 * hand from the placeholder rules' own points × roomWeight (see
 * placeholder-rules.ts) — not copied from a first test run — so a real
 * regression still fails the build.
 *
 * TODO: once real consultant-reviewed rule content replaces the
 * placeholders, migrate these to standalone JSON files under
 * tests/fixtures/plans/ (per the brief) and grow the set toward 20-30.
 */
const RULES = placeholderRulesAsRuleRows();

function fire(plan: Parameters<typeof fireRules>[0]) {
  return fireRules(plan, 0, RULES);
}

function elements(fired: ReturnType<typeof fire>) {
  return fired.map((f) => f.element).sort();
}

describe("engine fixtures", () => {
  it("fixture: everything in its favoured zone fires nothing, score 100", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual([]);
    expect(computeScore(fired)).toBe(100);
  });

  it("fixture: kitchen outside South-East", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "NW" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["kitchen"]);
    expect(computeScore(fired)).toBe(85); // 100 - 10*1.5
  });

  it("fixture: main door facing South", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "S",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["main_door"]);
    expect(computeScore(fired)).toBe(81); // round(100 - 12*1.6)
  });

  it("fixture: master bedroom outside South-West", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "NE" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["master_bedroom"]);
    expect(computeScore(fired)).toBe(91); // round(100 - 7*1.3)
  });

  it("fixture: toilet in North-East", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "NE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["toilet"]);
    expect(computeScore(fired)).toBe(90); // round(100 - 9*1.1)
  });

  it("fixture: puja outside North-East", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "SW" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["puja"]);
    expect(computeScore(fired)).toBe(96); // 100 - 4*1
  });

  it("fixture: staircase rising from North-East", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "NE" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["staircase"]);
    expect(computeScore(fired)).toBe(95); // 100 - 5*1
  });

  it("fixture: balcony outside North/East", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "SW" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["balcony"]);
    expect(computeScore(fired)).toBe(98); // round(100 - 3*0.8)
  });

  it("fixture: a store sits over the centre (Brahmasthan)", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "N", atCentre: true },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["centre"]);
    expect(computeScore(fired)).toBe(89); // round(100 - 8*1.4)
  });

  it("fixture: North-East corner missing", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
      outline: outlineMissingCorner("NE"),
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["corner_cut"]);
    expect(computeScore(fired)).toBe(94); // 100 - 6*1
  });

  it("fixture: South-West corner missing", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "SE" },
        { type: "master_bedroom", zone: "SW" },
        { type: "toilet", zone: "SE" },
        { type: "puja", zone: "NE" },
        { type: "staircase", zone: "SW" },
        { type: "balcony", zone: "N" },
        { type: "store", zone: "SW" },
      ],
      doorZone: "N",
      outline: outlineMissingCorner("SW"),
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["corner_cut"]);
    expect(computeScore(fired)).toBe(94); // 100 - 6*1
  });

  it("fixture: several issues at once combine additively", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "NW" }, // bad
        { type: "master_bedroom", zone: "SW" }, // good
        { type: "toilet", zone: "NE" }, // bad
        { type: "puja", zone: "NE" }, // good
        { type: "staircase", zone: "SW" }, // good
        { type: "balcony", zone: "N" }, // good
        { type: "store", zone: "SW" }, // good
      ],
      doorZone: "S", // bad
      outline: outlineMissingCorner("NE"), // bad
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(["corner_cut", "kitchen", "main_door", "toilet"]);
    expect(computeScore(fired)).toBe(50); // round(100 - (10*1.5 + 12*1.6 + 9*1.1 + 6*1))
  });

  it("fixture: worst case floors at 20, never goes negative", () => {
    const plan = buildTestPlan({
      rooms: [
        { type: "kitchen", zone: "NW" },
        { type: "master_bedroom", zone: "NE" },
        { type: "toilet", zone: "NE" },
        { type: "puja", zone: "SW" },
        { type: "staircase", zone: "NE" },
        { type: "balcony", zone: "SW" },
        { type: "store", zone: "N", atCentre: true },
        { type: "store", zone: "SW" },
      ],
      doorZone: "S",
      outline: [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
        { x: 200, y: 100 },
        { x: 300, y: 100 },
        { x: 300, y: 300 },
        { x: 100, y: 300 },
        { x: 100, y: 200 },
        { x: 0, y: 200 },
      ], // both NE and SW corners missing
    });
    const fired = fire(plan);
    expect(elements(fired)).toEqual(
      ["balcony", "centre", "corner_cut", "corner_cut", "kitchen", "main_door", "master_bedroom", "puja", "staircase", "toilet"].sort()
    );
    expect(computeScore(fired)).toBe(20); // raw total would be 100 - 87.8 = 12.2, floored at 20
  });

  it("after-fixes score never exceeds 100 and restores toward it", () => {
    const plan = buildTestPlan({
      rooms: [{ type: "kitchen", zone: "NW" }],
      doorZone: "N",
    });
    const fired = fire(plan);
    const after = computeAfterFixesScore(fired);
    expect(after).toBeLessThanOrEqual(100);
    expect(after).toBeGreaterThan(computeScore(fired));
  });
});
