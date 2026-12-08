import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateReportSlug } from "@/lib/id";
import { computeAfterFixesScore, computeScore } from "@/lib/vastu/scoring";
import type { Fix, FiredRuleSnapshot } from "@/lib/vastu/types";
import { sendReportReadyEmail } from "@/lib/email";
import { triggerJobProcessing } from "@/lib/jobs/process";

const schema = z.object({
  ruleIds: z.array(z.string()).min(1),
  language: z.enum(["en", "hi"]).default("en"),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid fulfilment request" }, { status: 400 });

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { draft: true, report: true } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "paid") return NextResponse.json({ error: "Order is not paid yet" }, { status: 400 });
  if (order.report) return NextResponse.json({ error: "Report already generated" }, { status: 409 });

  const rules = await prisma.rule.findMany({ where: { id: { in: parsed.data.ruleIds } } });
  const firedRules: FiredRuleSnapshot[] = rules.map((r) => ({
    ruleId: r.id,
    element: r.element,
    severity: r.severity as FiredRuleSnapshot["severity"],
    points: r.points,
    roomWeight: r.roomWeight,
    explanationEn: r.explanationEn,
    explanationHi: r.explanationHi,
    fixes: JSON.parse(r.fixes) as Fix[],
  }));

  const score = computeScore(firedRules);
  const afterFixesScore = computeAfterFixesScore(firedRules);
  const slug = generateReportSlug();

  const report = await prisma.report.create({
    data: {
      orderId: order.id,
      slug,
      mode: order.draft.mode,
      planAssetId: order.draft.planAssetId,
      directionLabel: order.draft.directionLabel,
      firedRules: JSON.stringify(firedRules),
      score,
      afterFixesScore,
      language: parsed.data.language,
      status: "pending_pdf",
    },
  });

  await prisma.manualFulfilmentTask.update({ where: { orderId: order.id }, data: { status: "done" } });

  await prisma.job.create({
    data: { type: "generate_pdf", payload: JSON.stringify({ reportId: report.id, slug: report.slug }) },
  });
  triggerJobProcessing();

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  if (order.buyerEmail) {
    await sendReportReadyEmail(order.buyerEmail, order.buyerName ?? undefined, `${siteUrl}/r/${slug}`);
  }

  return NextResponse.json({ slug: report.slug, score, afterFixesScore });
}
