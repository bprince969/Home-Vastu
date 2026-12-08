import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendFixReminderEmail, sendResumeReminderEmail, sendSingleRoomOfferEmail } from "@/lib/email";
import { SINGLE_ROOM_CHECK_PAISE, formatRupees } from "../../../../../config/pricing";
import type { FiredRuleSnapshot } from "@/lib/vastu/types";

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

const THIRTY_MIN_MS = 30 * 60 * 1000;
const TWENTY_FOUR_H_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

/**
 * §5.3 (abandoned-draft nudges) + §12 (7-day fix-tracker nudge) — meant to
 * be hit every few minutes by an external scheduler. Idempotent: each
 * reminder has its own *SentAt column, set the moment it's sent, so nothing
 * is ever nudged twice for the same reason.
 */
export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = Date.now();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const eligibleDrafts = await prisma.draft.findMany({
    where: {
      consentMarketing: true,
      contactEmail: { not: null },
      orders: { none: { status: "paid" } },
      OR: [{ reminder30SentAt: null }, { reminder24SentAt: null }],
    },
    take: BATCH_SIZE,
    orderBy: { createdAt: "asc" },
  });

  let sent30 = 0;
  let sent24 = 0;

  for (const draft of eligibleDrafts) {
    const ageMs = now - draft.createdAt.getTime();
    const resumeUrl = `${siteUrl}/start?draft=${draft.id}`;
    if (!draft.contactEmail) continue;

    if (!draft.reminder30SentAt && ageMs >= THIRTY_MIN_MS && ageMs < TWENTY_FOUR_H_MS) {
      await sendResumeReminderEmail(draft.contactEmail, draft.contactName ?? undefined, resumeUrl);
      await prisma.draft.update({ where: { id: draft.id }, data: { reminder30SentAt: new Date() } });
      sent30++;
      continue;
    }

    if (!draft.reminder24SentAt && ageMs >= TWENTY_FOUR_H_MS) {
      await sendSingleRoomOfferEmail(draft.contactEmail, draft.contactName ?? undefined, resumeUrl, formatRupees(SINGLE_ROOM_CHECK_PAISE));
      await prisma.draft.update({ where: { id: draft.id }, data: { reminder24SentAt: new Date() } });
      sent24++;
    }
  }

  // §12 fix tracker — one nudge per report, 7 days after it was created, if
  // the buyer still has unticked fixes and gave marketing consent.
  const eligibleReports = await prisma.report.findMany({
    where: { fixReminderSentAt: null, order: { draft: { consentMarketing: true } } },
    take: BATCH_SIZE,
    orderBy: { createdAt: "asc" },
    include: { order: true },
  });

  let sentFixReminder = 0;
  for (const report of eligibleReports) {
    const ageMs = now - report.createdAt.getTime();
    if (ageMs < SEVEN_DAYS_MS) continue;
    if (!report.order.buyerEmail) continue;

    const firedRules: FiredRuleSnapshot[] = JSON.parse(report.firedRules);
    const totalFixes = firedRules.reduce((sum, r) => sum + r.fixes.length, 0);
    const selected = report.selectedFixes ? (JSON.parse(report.selectedFixes) as string[]).length : 0;
    const unchecked = totalFixes - selected;

    if (unchecked > 0) {
      await sendFixReminderEmail(report.order.buyerEmail, report.order.buyerName ?? undefined, `${siteUrl}/r/${report.slug}`, unchecked);
      sentFixReminder++;
    }
    await prisma.report.update({ where: { id: report.id }, data: { fixReminderSentAt: new Date() } });
  }

  return NextResponse.json({ checkedDrafts: eligibleDrafts.length, sent30, sent24, checkedReports: eligibleReports.length, sentFixReminder });
}
