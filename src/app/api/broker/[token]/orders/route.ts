import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateReportForOrder } from "@/lib/vastu/report-generation";

const schema = z.object({ draftId: z.string() });

/**
 * §14 Phase 4 broker plan — spends one bulk credit instead of taking a
 * payment. No Razorpay order is created; the Order is marked paid directly.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const broker = await prisma.brokerAccount.findUnique({ where: { token } });
  if (!broker || !broker.active) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (broker.creditBalance <= 0) return NextResponse.json({ error: "No credits left — contact us to top up" }, { status: 402 });

  const draft = await prisma.draft.findUnique({ where: { id: parsed.data.draftId } });
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });

  // Atomic, race-safe spend: only succeeds while the balance is still positive.
  const spend = await prisma.brokerAccount.updateMany({
    where: { id: broker.id, creditBalance: { gt: 0 } },
    data: { creditBalance: { decrement: 1 } },
  });
  if (spend.count === 0) return NextResponse.json({ error: "No credits left — contact us to top up" }, { status: 402 });

  const order = await prisma.order.create({
    data: {
      draftId: draft.id,
      packageKey: "complete",
      amountPaise: 0,
      status: "paid",
      brokerId: broker.id,
      buyerName: draft.contactName,
      buyerPhone: draft.contactPhone,
      buyerEmail: draft.contactEmail,
    },
  });

  const generated = await generateReportForOrder(order.id);
  if (!generated) {
    // Refund the credit — the draft wasn't actually ready (no confirmed plan/direction).
    await prisma.brokerAccount.update({ where: { id: broker.id }, data: { creditBalance: { increment: 1 } } });
    await prisma.order.delete({ where: { id: order.id } });
    return NextResponse.json({ error: "Plan or direction not confirmed yet" }, { status: 400 });
  }

  return NextResponse.json({ orderId: order.id, slug: generated.slug });
}
