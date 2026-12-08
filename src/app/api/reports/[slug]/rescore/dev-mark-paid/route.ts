import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";
import { applyRescore } from "@/lib/vastu/report-generation";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  if (isRazorpayConfigured()) {
    return NextResponse.json({ error: "Not available once Razorpay is configured" }, { status: 403 });
  }
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug } });
  if (!report?.rescorePendingDraftId) return NextResponse.json({ error: "No pending re-score" }, { status: 400 });

  const result = await applyRescore(slug, report.rescorePendingDraftId);
  if (!result) return NextResponse.json({ error: "Could not re-score" }, { status: 400 });
  return NextResponse.json(result);
}
