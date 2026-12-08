import { prisma } from "@/lib/prisma";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { generateReportForOrder } from "@/lib/vastu/report-generation";
import { HOME_TO_COMPLETE_UPSELL_PAISE } from "../../config/pricing";
import { ensureReferralForOrder, markCreditClaimed, markReferralRedeemed } from "@/lib/referrals";

export async function upgradeOrderToComplete(orderId: string) {
  await prisma.order.update({
    where: { id: orderId },
    data: { packageKey: "complete", amountPaise: { increment: HOME_TO_COMPLETE_UPSELL_PAISE } },
  });
  await prisma.event.create({ data: { sessionId: `order-${orderId}`, orderId, name: "upsell_accepted" } });
}

/** Idempotent: safe to call more than once for the same order (webhook retries). */
export async function markOrderPaid(orderId: string, paymentId: string, signature?: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return null;
  if (order.status === "paid") return order; // already processed

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: "paid", razorpayPaymentId: paymentId, razorpaySignature: signature },
  });

  await prisma.event.create({
    data: { sessionId: `order-${orderId}`, orderId, name: "purchase", props: JSON.stringify({ amountPaise: order.amountPaise }) },
  });

  // Default Phase 2 path: the plan + direction are already confirmed, so the
  // report generates instantly. Falls back to the Phase 1 manual queue only
  // if, for some reason, the draft never got a confirmed plan.
  const generated = await generateReportForOrder(orderId);
  if (!generated) {
    await prisma.manualFulfilmentTask.upsert({ where: { orderId }, create: { orderId }, update: {} });
    if (updated.buyerEmail) {
      await sendOrderConfirmationEmail(updated.buyerEmail, updated.buyerName ?? undefined);
    }
  }

  // §12 referrals — only confirmed once the order is actually paid.
  await ensureReferralForOrder(orderId);
  if (updated.appliedReferralId) await markReferralRedeemed(updated.appliedReferralId, orderId);
  if (updated.claimedCreditReferralId) await markCreditClaimed(updated.claimedCreditReferralId, orderId);

  return updated;
}
