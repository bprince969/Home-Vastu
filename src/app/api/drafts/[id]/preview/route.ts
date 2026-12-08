import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PlanSchema } from "@/lib/vastu/plan-schema";
import { loadRuleRows } from "@/lib/vastu/rules-repo";
import { fireRules } from "@/lib/vastu/engine";
import { computeAfterFixesScore, computeScore } from "@/lib/vastu/scoring";

/**
 * §5.6 Step 4 — the free preview: everything is computed, but only the
 * first (most severe) issue is sent in full; the rest are counts only, so
 * the client can render them blurred without the product's actual value
 * (full explanations + fixes) ever reaching the browser unpaid.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const draft = await prisma.draft.findUnique({ where: { id } });
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  if (!draft.planJson || draft.directionDegrees === null) {
    return NextResponse.json({ error: "Plan or direction not set yet" }, { status: 400 });
  }

  const plan = PlanSchema.parse(JSON.parse(draft.planJson));
  const rules = await loadRuleRows(draft.mode);
  const fired = fireRules(plan, draft.directionDegrees, rules, { slopeDegrees: draft.slopeDirectionDegrees ?? undefined });

  const score = computeScore(fired);
  const afterFixesScore = computeAfterFixesScore(fired);

  const sorted = [...fired].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
  const [first, ...rest] = sorted;

  const severityCounts = { major: 0, moderate: 0, minor: 0 };
  for (const f of fired) severityCounts[f.severity]++;

  return NextResponse.json({
    score,
    afterFixesScore,
    totalIssues: fired.length,
    severityCounts,
    firstIssue: first
      ? {
          element: first.element,
          severity: first.severity,
          explanationEn: first.explanationEn,
          explanationHi: first.explanationHi,
        }
      : null,
    remainingElements: rest.map((r) => r.element),
  });
}

function severityRank(s: string): number {
  return s === "major" ? 3 : s === "moderate" ? 2 : 1;
}
