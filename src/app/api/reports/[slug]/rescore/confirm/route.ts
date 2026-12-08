import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSignature } from "@/lib/payments/razorpay";
import { applyRescore } from "@/lib/vastu/report-generation";

const schema = z.object({
  razorpay_payment_id: z.string(),
  razorpay_order_id: z.string(),
  razorpay_signature: z.string(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = parsed.data;

  const report = await prisma.report.findUnique({ where: { slug } });
  if (!report || report.rescoreRazorpayOrderId !== razorpay_order_id || !report.rescorePendingDraftId) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }

  const valid = verifyPaymentSignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
  if (!valid) return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });

  const result = await applyRescore(slug, report.rescorePendingDraftId);
  if (!result) return NextResponse.json({ error: "Could not re-score" }, { status: 400 });

  return NextResponse.json(result);
}
