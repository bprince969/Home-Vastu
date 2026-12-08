import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendSeasonalChecklistEmail } from "@/lib/email";

const schema = z.object({ campaignKey: z.enum(["diwali_cleaning", "griha_pravesh"]) });

/**
 * §12 — admin-triggered (Diwali's date isn't computable without a lunar
 * calendar library). Dedup via SeasonalCampaignSend so re-clicking never
 * double-sends to the same paid, consenting buyer.
 */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { campaignKey } = parsed.data;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const candidates = await prisma.order.findMany({
    where: {
      status: "paid",
      buyerEmail: { not: null },
      draft: { consentMarketing: true },
      report: { isNot: null },
      seasonalSends: { none: { campaignKey } },
    },
    include: { report: true },
    take: 500,
  });

  let sent = 0;
  for (const order of candidates) {
    if (!order.buyerEmail || !order.report) continue;
    await sendSeasonalChecklistEmail(order.buyerEmail, order.buyerName ?? undefined, campaignKey, `${siteUrl}/r/${order.report.slug}`);
    await prisma.seasonalCampaignSend.create({ data: { campaignKey, orderId: order.id } });
    sent++;
  }

  return NextResponse.json({ candidates: candidates.length, sent });
}
