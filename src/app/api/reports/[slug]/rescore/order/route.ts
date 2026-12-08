import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ADDONS } from "../../../../../../../config/pricing";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/payments/razorpay";

const schema = z.object({ draftId: z.string() });

/** The paid ₹99 path (Home tier, or a Complete report that already used its free re-score). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const report = await prisma.report.findUnique({ where: { slug } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const amountPaise = ADDONS.rescore.pricePaise;
  let razorpayOrderId: string;
  if (isRazorpayConfigured()) {
    const rpOrder = await createRazorpayOrder({
      amountPaise,
      receipt: `rescore_${report.id}`.slice(0, 40),
      notes: { reportSlug: slug },
    });
    razorpayOrderId = rpOrder.id;
  } else {
    razorpayOrderId = `dev_rescore_${report.id}_${Date.now()}`;
  }

  await prisma.report.update({
    where: { slug },
    data: { rescoreRazorpayOrderId: razorpayOrderId, rescorePendingDraftId: parsed.data.draftId },
  });

  return NextResponse.json({
    razorpayOrderId,
    amountPaise,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? null,
    devMode: !isRazorpayConfigured(),
  });
}
