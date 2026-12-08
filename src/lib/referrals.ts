import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

function generateCode(): string {
  return randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
}

/** Called once an order is paid — every paid order gets its own shareable referral code. */
export async function ensureReferralForOrder(orderId: string) {
  const existing = await prisma.referral.findUnique({ where: { ownerOrderId: orderId } });
  if (existing) return existing;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.referral.create({ data: { code: generateCode(), ownerOrderId: orderId } });
    } catch {
      // code collision (vanishingly unlikely) — retry with a new one
    }
  }
  return null;
}

/**
 * Validates a referral code entered at checkout. Returns the discount to
 * apply (0 if invalid/self-referred/already used) — never trusts the
 * client for the amount.
 */
export async function validateReferralCode(
  code: string,
  newBuyer: { phone?: string | null; email?: string | null }
): Promise<{ referralId: string; discountPaise: number } | null> {
  const referral = await prisma.referral.findUnique({
    where: { code: code.toUpperCase() },
    include: { ownerOrder: true },
  });
  if (!referral || referral.redeemedByOrderId) return null;

  const owner = referral.ownerOrder;
  const sameBuyer =
    (!!newBuyer.phone && newBuyer.phone === owner.buyerPhone) || (!!newBuyer.email && newBuyer.email === owner.buyerEmail);
  if (sameBuyer) return null; // no self-referral

  return { referralId: referral.id, discountPaise: referral.creditPaise };
}

export async function markReferralRedeemed(referralId: string, redeemedByOrderId: string) {
  await prisma.referral.update({ where: { id: referralId }, data: { redeemedByOrderId, redeemedAt: new Date() } });
}

/** A returning referrer's own ₹50 credit, auto-applied to their next purchase (§12). */
export async function findUnclaimedCredit(buyer: { phone?: string | null; email?: string | null }) {
  if (!buyer.phone && !buyer.email) return null;

  const referral = await prisma.referral.findFirst({
    where: {
      creditClaimedOrderId: null,
      redeemedByOrderId: { not: null },
      ownerOrder: {
        OR: [
          buyer.phone ? { buyerPhone: buyer.phone } : undefined,
          buyer.email ? { buyerEmail: buyer.email } : undefined,
        ].filter(Boolean) as object[],
      },
    },
  });
  return referral ? { referralId: referral.id, creditPaise: referral.creditPaise } : null;
}

export async function markCreditClaimed(referralId: string, orderId: string) {
  await prisma.referral.update({ where: { id: referralId }, data: { creditClaimedOrderId: orderId, creditClaimedAt: new Date() } });
}
