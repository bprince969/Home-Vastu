import { prisma } from "@/lib/prisma";
import { generateReportSlug } from "@/lib/id";
import { sendReportReadyEmail } from "@/lib/email";
import { triggerJobProcessing } from "@/lib/jobs/process";
import { PlanSchema } from "./plan-schema";
import { loadRuleRows } from "./rules-repo";
import { fireRules } from "./engine";
import { computeAfterFixesScore, computeScore } from "./scoring";

/**
 * The default Phase 2 path: run the automated engine the instant an order
 * is paid, so the buyer's report unlocks immediately (§5.6 "instant unlock
 * with the diya reveal"). Returns null if the draft has no confirmed plan
 * yet — the caller falls back to the Phase 1 manual fulfilment queue.
 */
export async function generateReportForOrder(orderId: string): Promise<{ slug: string } | null> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { draft: true, report: true } });
  if (!order) return null;
  if (order.report) return { slug: order.report.slug }; // already generated — idempotent

  const { draft } = order;
  if (!draft.planJson || draft.directionDegrees === null || !draft.confirmed) return null;

  const plan = PlanSchema.parse(JSON.parse(draft.planJson));
  const rules = await loadRuleRows(draft.mode);
  const fired = fireRules(plan, draft.directionDegrees, rules, { slopeDegrees: draft.slopeDirectionDegrees ?? undefined });

  const score = computeScore(fired);
  const afterFixesScore = computeAfterFixesScore(fired);
  const slug = generateReportSlug();

  // §4 before-buy mode — every plan in the same comparison session gets
  // scored too, so the report can show them side by side with a "Best
  // Vastu" pick. Only scores are computed for the siblings, not full reports.
  let comparisonJson: string | null = null;
  if (draft.mode === "before_buy" && draft.comparisonGroupId) {
    const siblings = await prisma.draft.findMany({ where: { comparisonGroupId: draft.comparisonGroupId } });
    const results = siblings
      .filter((d) => d.planJson && d.directionDegrees !== null)
      .map((d, i) => {
        const siblingPlan = PlanSchema.parse(JSON.parse(d.planJson!));
        const siblingFired = fireRules(siblingPlan, d.directionDegrees!, rules);
        return {
          draftId: d.id,
          label: `Plan ${i + 1}`,
          score: computeScore(siblingFired),
          afterFixesScore: computeAfterFixesScore(siblingFired),
        };
      });
    if (results.length > 1) {
      const bestId = results.reduce((best, r) => (r.afterFixesScore > best.afterFixesScore ? r : best), results[0]).draftId;
      comparisonJson = JSON.stringify(results.map((r) => ({ ...r, isBest: r.draftId === bestId })));
    }
  }

  const report = await prisma.report.create({
    data: {
      orderId: order.id,
      slug,
      mode: draft.mode,
      planAssetId: draft.planAssetId,
      planJson: draft.planJson,
      directionLabel: draft.directionLabel,
      directionDegrees: draft.directionDegrees,
      slopeDirectionLabel: draft.slopeDirectionLabel,
      firedRules: JSON.stringify(fired),
      score,
      afterFixesScore,
      comparisonJson,
      language: draft.language,
      status: "pending_pdf",
    },
  });

  await prisma.job.create({
    data: { type: "generate_pdf", payload: JSON.stringify({ reportId: report.id, slug: report.slug }) },
  });
  triggerJobProcessing();

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  if (order.buyerEmail) {
    await sendReportReadyEmail(order.buyerEmail, order.buyerName ?? undefined, `${siteUrl}/r/${slug}`);
  }

  return { slug: report.slug };
}

/**
 * §12 re-score — recomputes the same report in place from an edited/updated
 * draft (new plan and/or direction), overwriting score/afterFixesScore/
 * firedRules but keeping the same slug so old links keep working.
 */
export async function applyRescore(reportSlug: string, draftId: string): Promise<{ slug: string } | null> {
  const [report, draft] = await Promise.all([
    prisma.report.findUnique({ where: { slug: reportSlug } }),
    prisma.draft.findUnique({ where: { id: draftId } }),
  ]);
  if (!report || !draft) return null;
  if (!draft.planJson || draft.directionDegrees === null || !draft.confirmed) return null;

  const plan = PlanSchema.parse(JSON.parse(draft.planJson));
  const rules = await loadRuleRows(draft.mode);
  const fired = fireRules(plan, draft.directionDegrees, rules, { slopeDegrees: draft.slopeDirectionDegrees ?? undefined });

  const score = computeScore(fired);
  const afterFixesScore = computeAfterFixesScore(fired);

  await prisma.report.update({
    where: { slug: reportSlug },
    data: {
      planAssetId: draft.planAssetId,
      planJson: draft.planJson,
      directionLabel: draft.directionLabel,
      directionDegrees: draft.directionDegrees,
      slopeDirectionLabel: draft.slopeDirectionLabel,
      firedRules: JSON.stringify(fired),
      score,
      afterFixesScore,
      selectedFixes: null, // last run's ticked fixes no longer line up with the new firedRules
      status: "pending_pdf",
      pdfAssetId: null,
      rescoreUsed: true,
      rescoreRazorpayOrderId: null,
      rescorePendingDraftId: null,
    },
  });

  await prisma.job.create({
    data: { type: "generate_pdf", payload: JSON.stringify({ reportId: report.id, slug: report.slug }) },
  });
  triggerJobProcessing();

  return { slug: report.slug };
}
