import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { HOME_TO_COMPLETE_UPSELL_PAISE } from "../../../../../../config/pricing";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/payments/razorpay";

/** §5.6 — Home Report buyer upgrades to Complete by paying the ₹200 difference, one tap. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "paid") return NextResponse.json({ error: "Order is not paid yet" }, { status: 400 });
  if (order.packageKey !== "home") return NextResponse.json({ error: "Only Home Report buyers can take this upsell" }, { status: 400 });

  let razorpayOrderId: string;
  if (isRazorpayConfigured()) {
    const rpOrder = await createRazorpayOrder({
      amountPaise: HOME_TO_COMPLETE_UPSELL_PAISE,
      receipt: `upsell_${order.id}`.slice(0, 40),
      notes: { orderId: order.id, upsell: "home_to_complete" },
    });
    razorpayOrderId = rpOrder.id;
  } else {
    razorpayOrderId = `dev_upsell_${order.id}_${Date.now()}`;
  }

  await prisma.order.update({ where: { id: order.id }, data: { upsellRazorpayOrderId: razorpayOrderId } });

  return NextResponse.json({
    razorpayOrderId,
    amountPaise: HOME_TO_COMPLETE_UPSELL_PAISE,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? null,
    devMode: !isRazorpayConfigured(),
  });
}
