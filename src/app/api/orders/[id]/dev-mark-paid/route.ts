import { NextRequest, NextResponse } from "next/server";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";
import { markOrderPaid } from "@/lib/orders";

/**
 * Dev-only shortcut: lets the funnel be tested end-to-end before real
 * Razorpay keys exist. Refuses to run once real keys are configured, so it
 * can never be used to skip a real payment.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (isRazorpayConfigured()) {
    return NextResponse.json({ error: "Not available once Razorpay is configured" }, { status: 403 });
  }
  const { id } = await params;
  const order = await markOrderPaid(id, `dev_payment_${id}`);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
