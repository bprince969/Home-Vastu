import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSignature } from "@/lib/payments/razorpay";
import { upgradeOrderToComplete } from "@/lib/orders";

const schema = z.object({
  razorpay_payment_id: z.string(),
  razorpay_order_id: z.string(),
  razorpay_signature: z.string(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = parsed.data;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.upsellRazorpayOrderId !== razorpay_order_id) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }
  if (order.packageKey === "complete") return NextResponse.json({ ok: true }); // already upgraded — idempotent

  const valid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });
  if (!valid) return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });

  await upgradeOrderToComplete(order.id);
  return NextResponse.json({ ok: true });
}
