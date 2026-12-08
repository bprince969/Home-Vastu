export type FixLevel = 1 | 2 | 3 | 4;

export type Fix = {
  id: string;
  level: FixLevel;
  textEn: string;
  textHi: string;
  renterSafe: boolean;
  costRange?: string;
  /** Share (0–1) of this rule's points restored if this fix is applied. */
  restorePercent: number;
  safetyNote?: string;
  productIds?: string[];
};

export type RuleSeverity = "major" | "moderate" | "minor";

/**
 * A frozen copy of a Rule at the moment it fired, stored on the Report so
 * later edits to the live rule table never change a buyer's past report.
 */
export type FiredRuleSnapshot = {
  ruleId: string;
  element: string;
  severity: RuleSeverity;
  points: number;
  roomWeight: number;
  explanationEn: string;
  explanationHi: string;
  fixes: Fix[];
};
