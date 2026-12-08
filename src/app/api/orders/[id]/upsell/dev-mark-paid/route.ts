import { NextRequest, NextResponse } from "next/server";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";
import { upgradeOrderToComplete } from "@/lib/orders";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (isRazorpayConfigured()) {
    return NextResponse.json({ error: "Not available once Razorpay is configured" }, { status: 403 });
  }
  const { id } = await params;
  await upgradeOrderToComplete(id);
  return NextResponse.json({ ok: true });
}
