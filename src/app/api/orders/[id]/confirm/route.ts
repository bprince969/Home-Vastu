import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSignature } from "@/lib/payments/razorpay";
import { markOrderPaid } from "@/lib/orders";

const schema = z.object({
  razorpay_payment_id: z.string(),
  razorpay_order_id: z.string(),
  razorpay_signature: z.string(),
});

/**
 * Called by the Razorpay Checkout success handler for a fast UI update.
 * The webhook (/api/webhooks/razorpay) is the source of truth and is
 * idempotent, so a missed or duplicate call here is harmless.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = parsed.data;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.razorpayOrderId !== razorpay_order_id) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }

  const valid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });
  if (!valid) return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });

  await markOrderPaid(order.id, razorpay_payment_id, razorpay_signature);
  return NextResponse.json({ ok: true });
}
