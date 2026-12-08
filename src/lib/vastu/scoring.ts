import type { FiredRuleSnapshot } from "./types";

export const STARTING_SCORE = 100;
export const SCORE_FLOOR = 20;

function clampScore(score: number): number {
  return Math.max(SCORE_FLOOR, Math.min(STARTING_SCORE, Math.round(score)));
}

/** §8.2: start at 100, subtract points × roomWeight for each fired rule, floor at 20. */
export function computeScore(firedRules: FiredRuleSnapshot[]): number {
  const deductions = firedRules.reduce((sum, rule) => sum + rule.points * rule.roomWeight, 0);
  return clampScore(STARTING_SCORE - deductions);
}

/**
 * After-fixes score: for each fired rule, add back points × roomWeight ×
 * restorePercent of the best available fix, or of a chosen fix id when the
 * buyer has picked one (selectedFixIds), per rule.
 */
export function computeAfterFixesScore(
  firedRules: FiredRuleSnapshot[],
  selectedFixIds?: Set<string>
): number {
  const base = computeScore(firedRules);
  let restored = 0;

  for (const rule of firedRules) {
    if (rule.fixes.length === 0) continue;

    // When fixes are selected, a rule can have more than one of its fixes
    // ticked at once — credit the best (highest-restoring) one among those
    // actually ticked, not just the first one `find` happens to hit in
    // array order (that previously under-counted, and could even make the
    // score drop when ticking an *additional*, lower-order fix).
    const candidates = selectedFixIds ? rule.fixes.filter((f) => selectedFixIds.has(f.id)) : rule.fixes;
    const fix = candidates.length > 0 ? candidates.reduce((best, f) => (f.restorePercent > best.restorePercent ? f : best)) : null;

    if (fix) {
      restored += rule.points * rule.roomWeight * fix.restorePercent;
    }
  }

  return clampScore(base + restored);
}

export function scoreLabel(score: number): { en: string; hi: string } {
  if (score >= 80) return { en: "Well aligned", hi: "अच्छी तरह संरेखित" };
  if (score >= 60) return { en: "Mostly aligned", hi: "ज़्यादातर संरेखित" };
  if (score >= 40) return { en: "Needs attention", hi: "ध्यान देने की ज़रूरत" };
  return { en: "Needs care", hi: "सुधार की ज़रूरत" };
}
