import { Resend } from "resend";
import { BRAND } from "../../config/brand";

function client(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  return key ? new Resend(key) : null;
}

/** Logs to console instead of sending when RESEND_API_KEY is unset — fine for local dev. */
async function send(to: string, subject: string, html: string) {
  const resend = client();
  if (!resend) {
    console.log(`[email:dev] to=${to} subject="${subject}"\n${html}`);
    return;
  }
  await resend.emails.send({ from: process.env.EMAIL_FROM || `${BRAND.name} <no-reply@example.com>`, to, subject, html });
}

export async function sendOrderConfirmationEmail(to: string, name?: string) {
  await send(
    to,
    `${BRAND.name}: payment received`,
    `<p>Hi ${name ?? "there"},</p><p>We've received your payment. Our Vastu team is preparing your report by hand right now — you'll get it by email within a few hours.</p><p>— ${BRAND.name}</p>`
  );
}

export async function sendReportReadyEmail(to: string, name: string | undefined, reportUrl: string) {
  await send(
    to,
    `${BRAND.name}: your report is ready`,
    `<p>Hi ${name ?? "there"},</p><p>Your Vastu report is ready: <a href="${reportUrl}">${reportUrl}</a></p><p>— ${BRAND.name}</p>`
  );
}

/** §5.3 — sent 30 minutes after an abandoned draft, if the buyer gave contact details with consent. */
export async function sendResumeReminderEmail(to: string, name: string | undefined, resumeUrl: string) {
  await send(
    to,
    `${BRAND.name}: finish checking your home's Vastu score`,
    `<p>Hi ${name ?? "there"},</p><p>You were partway through checking your home — pick up right where you left off: <a href="${resumeUrl}">${resumeUrl}</a></p><p>— ${BRAND.name}</p>`
  );
}

/** §5.3 — sent 24 hours after an abandoned draft, includes the ₹149 single-room downsell. */
export async function sendSingleRoomOfferEmail(to: string, name: string | undefined, resumeUrl: string, priceLabel: string) {
  await send(
    to,
    `${BRAND.name}: or just check one room for ${priceLabel}`,
    `<p>Hi ${name ?? "there"},</p><p>Still deciding? Check just one room's Vastu for ${priceLabel} instead: <a href="${resumeUrl}">${resumeUrl}</a></p><p>— ${BRAND.name}</p>`
  );
}

/** §12 fix tracker — one gentle nudge, 7 days after a report is ready, for fixes still unticked. */
export async function sendFixReminderEmail(to: string, name: string | undefined, reportUrl: string, uncheckedCount: number) {
  await send(
    to,
    `${BRAND.name}: ${uncheckedCount} easy fix${uncheckedCount === 1 ? "" : "es"} still waiting`,
    `<p>Hi ${name ?? "there"},</p><p>Your weekend action plan still has ${uncheckedCount} fix${uncheckedCount === 1 ? "" : "es"} left — most take a few minutes: <a href="${reportUrl}">${reportUrl}</a></p><p>— ${BRAND.name}</p>`
  );
}

/** §12 seasonal reminders — practical checklists only, no predictions, consent-only, admin-triggered. */
export async function sendSeasonalChecklistEmail(
  to: string,
  name: string | undefined,
  campaignKey: "diwali_cleaning" | "griha_pravesh",
  reportUrl: string
) {
  const content =
    campaignKey === "diwali_cleaning"
      ? {
          subject: `${BRAND.name}: a quick Vastu-friendly Diwali cleaning checklist`,
          body: `<p>Hi ${name ?? "there"},</p><p>A few traditional, practical things worth doing before Diwali cleaning: clear clutter from your home's centre, keep the North-East well lit, and declutter entrances. Your full report has the detail: <a href="${reportUrl}">${reportUrl}</a></p><p>— ${BRAND.name}</p>`,
        }
      : {
          subject: `${BRAND.name}: a simple Griha Pravesh checklist`,
          body: `<p>Hi ${name ?? "there"},</p><p>A few traditional, practical things to check before Griha Pravesh: the home is clean and well lit, the puja corner is set up, and your weekend action plan's free fixes are done. Your full report: <a href="${reportUrl}">${reportUrl}</a></p><p>— ${BRAND.name}</p>`,
        };
  await send(to, content.subject, content.body);
}
