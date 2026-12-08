import { describe, expect, it } from "vitest";
import { computeAfterFixesScore, computeScore, scoreLabel, STARTING_SCORE } from "./scoring";
import type { FiredRuleSnapshot } from "./types";

function rule(overrides: Partial<FiredRuleSnapshot> = {}): FiredRuleSnapshot {
  return {
    ruleId: "r1",
    element: "kitchen",
    severity: "major",
    points: 10,
    roomWeight: 1,
    explanationEn: "",
    explanationHi: "",
    fixes: [],
    ...overrides,
  };
}

describe("computeScore", () => {
  it("starts at 100 with no fired rules", () => {
    expect(computeScore([])).toBe(STARTING_SCORE);
  });

  it("subtracts points x roomWeight per rule", () => {
    expect(computeScore([rule({ points: 10, roomWeight: 2 }), rule({ points: 5, roomWeight: 1 })])).toBe(
      100 - 20 - 5
    );
  });

  it("floors at 20 however many rules fire", () => {
    const many = Array.from({ length: 20 }, () => rule({ points: 10, roomWeight: 1 }));
    expect(computeScore(many)).toBe(20);
  });
});

describe("computeAfterFixesScore", () => {
  it("restores points using the best available fix by default", () => {
    const rules = [
      rule({
        points: 20,
        roomWeight: 1,
        fixes: [
          { id: "f1", level: 1, textEn: "", textHi: "", renterSafe: true, restorePercent: 0.5 },
          { id: "f2", level: 3, textEn: "", textHi: "", renterSafe: false, restorePercent: 1 },
        ],
      }),
    ];
    // base score 80, best fix restores 100% of 20 -> back to 100
    expect(computeAfterFixesScore(rules)).toBe(100);
  });

  it("restores only the chosen fix when selectedFixIds is given", () => {
    const rules = [
      rule({
        points: 20,
        roomWeight: 1,
        fixes: [
          { id: "f1", level: 1, textEn: "", textHi: "", renterSafe: true, restorePercent: 0.5 },
          { id: "f2", level: 3, textEn: "", textHi: "", renterSafe: false, restorePercent: 1 },
        ],
      }),
    ];
    expect(computeAfterFixesScore(rules, new Set(["f1"]))).toBe(90);
  });

  it("regression: ticking more than one fix on the same rule credits the best of them, not whichever comes first in the array", () => {
    const rules = [
      rule({
        points: 20,
        roomWeight: 1,
        fixes: [
          { id: "f1", level: 1, textEn: "", textHi: "", renterSafe: true, restorePercent: 0.3 },
          { id: "f2", level: 4, textEn: "", textHi: "", renterSafe: false, restorePercent: 1 },
        ],
      }),
    ];
    // Both f1 (listed first, lower restorePercent) and f2 are ticked —
    // previously `.find()` locked onto f1 and ignored f2 entirely.
    expect(computeAfterFixesScore(rules, new Set(["f1", "f2"]))).toBe(100);
  });

  it("regression: ticking an additional, lower-value fix never lowers the score", () => {
    const rules = [
      rule({
        points: 20,
        roomWeight: 1,
        fixes: [
          { id: "f1", level: 1, textEn: "", textHi: "", renterSafe: true, restorePercent: 0.3 },
          { id: "f2", level: 4, textEn: "", textHi: "", renterSafe: false, restorePercent: 1 },
        ],
      }),
    ];
    const withF2Only = computeAfterFixesScore(rules, new Set(["f2"]));
    const withBoth = computeAfterFixesScore(rules, new Set(["f2", "f1"]));
    expect(withBoth).toBeGreaterThanOrEqual(withF2Only);
  });

  it("never exceeds 100", () => {
    const rules = [
      rule({
        points: 5,
        fixes: [{ id: "f1", level: 1, textEn: "", textHi: "", renterSafe: true, restorePercent: 2 }],
      }),
    ];
    expect(computeAfterFixesScore(rules)).toBe(100);
  });
});

describe("scoreLabel", () => {
  it("maps score ranges to labels", () => {
    expect(scoreLabel(85).en).toBe("Well aligned");
    expect(scoreLabel(65).en).toBe("Mostly aligned");
    expect(scoreLabel(45).en).toBe("Needs attention");
    expect(scoreLabel(25).en).toBe("Needs care");
  });
});
