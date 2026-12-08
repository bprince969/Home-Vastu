import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";
import { markOrderPaid, upgradeOrderToComplete } from "@/lib/orders";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  if (!signature || !verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const payload = JSON.parse(rawBody);
  const event = payload.event as string;

  if (event === "payment.captured" || event === "order.paid") {
    const payment = payload.payload?.payment?.entity;
    const razorpayOrderId: string | undefined = payment?.order_id;
    const razorpayPaymentId: string | undefined = payment?.id;

    if (razorpayOrderId && razorpayPaymentId) {
      const order = await prisma.order.findUnique({ where: { razorpayOrderId } });
      if (order) {
        await markOrderPaid(order.id, razorpayPaymentId);
      } else {
        const upsellOrder = await prisma.order.findUnique({ where: { upsellRazorpayOrderId: razorpayOrderId } });
        if (upsellOrder && upsellOrder.packageKey === "home") {
          await upgradeOrderToComplete(upsellOrder.id);
        }
      }
    }
  }

  return NextResponse.json({ ok: true });
}
