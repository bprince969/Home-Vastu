import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PACKAGES, type PackageKey } from "../../../../config/pricing";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/payments/razorpay";
import { findUnclaimedCredit, validateReferralCode } from "@/lib/referrals";

const schema = z.object({
  draftId: z.string(),
  packageKey: z.enum(["home", "complete", "business"]),
  referralCode: z.string().max(12).optional(),
});

const MIN_AMOUNT_PAISE = 4900; // never let stacked discounts take an order below ~₹49

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order request" }, { status: 400 });
  }
  const { draftId, packageKey, referralCode } = parsed.data;

  const draft = await prisma.draft.findUnique({ where: { id: draftId } });
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  if (!draft.contactPhone && !draft.contactEmail) {
    return NextResponse.json({ error: "Add a phone or email before checkout" }, { status: 400 });
  }

  const buyer = { phone: draft.contactPhone, email: draft.contactEmail };

  // Amount always starts from server-side config — never trust a client-sent price.
  let amountPaise: number = PACKAGES[packageKey as PackageKey].pricePaise;

  let appliedReferralId: string | null = null;
  if (referralCode) {
    const applied = await validateReferralCode(referralCode, buyer);
    if (applied) {
      appliedReferralId = applied.referralId;
      amountPaise -= applied.discountPaise;
    }
  }

  const credit = await findUnclaimedCredit(buyer);
  if (credit) amountPaise -= credit.creditPaise;

  amountPaise = Math.max(MIN_AMOUNT_PAISE, amountPaise);

  const receipt = `draft_${draft.id}`.slice(0, 40);

  let razorpayOrderId: string;
  if (isRazorpayConfigured()) {
    const rpOrder = await createRazorpayOrder({ amountPaise, receipt, notes: { draftId: draft.id, packageKey } });
    razorpayOrderId = rpOrder.id;
  } else {
    // Local/dev fallback so the funnel can be built and tested without live keys.
    razorpayOrderId = `dev_order_${draft.id}_${Date.now()}`;
  }

  const order = await prisma.order.create({
    data: {
      draftId: draft.id,
      packageKey,
      amountPaise,
      razorpayOrderId,
      buyerName: draft.contactName,
      buyerPhone: draft.contactPhone,
      buyerEmail: draft.contactEmail,
      referralCode: referralCode?.toUpperCase(),
      appliedReferralId,
      claimedCreditReferralId: credit?.referralId,
    },
  });

  await prisma.draft.update({ where: { id: draft.id }, data: { step: "done" } });

  return NextResponse.json({
    orderId: order.id,
    razorpayOrderId,
    amountPaise,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? null,
    devMode: !isRazorpayConfigured(),
    discountApplied: appliedReferralId !== null,
    creditApplied: !!credit,
  });
}
