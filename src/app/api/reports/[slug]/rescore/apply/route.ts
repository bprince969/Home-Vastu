import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getEntitlements } from "@/lib/entitlements";
import { applyRescore } from "@/lib/vastu/report-generation";

const schema = z.object({ draftId: z.string() });

/** The free path (Complete, not yet used). The paid path goes through rescore/order + rescore/confirm instead. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const report = await prisma.report.findUnique({ where: { slug }, include: { order: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const entitlements = getEntitlements(report.order.packageKey);
  if (!entitlements.oneFreeRescore || report.rescoreUsed) {
    return NextResponse.json({ error: "Free re-score isn't available for this report" }, { status: 403 });
  }

  const result = await applyRescore(slug, parsed.data.draftId);
  if (!result) return NextResponse.json({ error: "Could not re-score — plan or direction missing" }, { status: 400 });

  return NextResponse.json(result);
}
