import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

const MAX_JOBS_PER_RUN = 5;
const MAX_ATTEMPTS = 3;

/**
 * Shared by /api/cron/jobs (an external scheduler's entry point) and
 * `triggerJobProcessing` (an immediate fire-and-forget nudge called right
 * after a job is created) so both paths run the exact same logic.
 */
export async function processPendingJobs(): Promise<{ id: string; status: string; error?: string }[]> {
  const jobs = await prisma.job.findMany({
    where: { status: "pending", runAfter: { lte: new Date() } },
    take: MAX_JOBS_PER_RUN,
    orderBy: { createdAt: "asc" },
  });

  const results = [];
  for (const job of jobs) {
    await prisma.job.update({ where: { id: job.id }, data: { status: "processing", attempts: { increment: 1 } } });
    try {
      if (job.type === "generate_pdf") {
        await processGeneratePdf(JSON.parse(job.payload));
      }
      await prisma.job.update({ where: { id: job.id }, data: { status: "done" } });
      results.push({ id: job.id, status: "done" });
    } catch (err) {
      const lastError = err instanceof Error ? err.message : "Unknown error";
      const failedForGood = job.attempts + 1 >= MAX_ATTEMPTS;
      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: failedForGood ? "failed" : "pending",
          lastError,
          runAfter: failedForGood ? undefined : new Date(Date.now() + 60_000 * (job.attempts + 1)),
        },
      });
      results.push({ id: job.id, status: "error", error: lastError });
    }
  }
  return results;
}

/**
 * Nudges job processing right away instead of waiting for the next external
 * cron tick (which isn't configured in local dev, and may run once a minute
 * even in production) — fire-and-forget, never throws, never blocks the
 * caller. The Job row + /api/cron/jobs stay the source of truth and the
 * retry backstop; this just makes the common case feel instant.
 */
export function triggerJobProcessing(): void {
  processPendingJobs().catch((err) => {
    console.error("[jobs] immediate processing failed", err);
  });
}

async function processGeneratePdf(payload: { reportId: string; slug: string; lang?: "hi" }) {
  // Imported lazily — keeps Playwright (and its browser binary) out of the
  // cold path for every other route.
  const { chromium } = await import("playwright");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const langParam = payload.lang ? `&lang=${payload.lang}` : "";
    await page.goto(`${siteUrl}/r/${payload.slug}?print=1${langParam}`, { waitUntil: "networkidle" });
    // `?print=1` already disables the score dials' count-up animation (see
    // ScoreDial's disableAnimation prop) so this is just a small safety
    // margin for anything else still settling, same precedent as the
    // share-card route's own wait for the same class of bug.
    await page.waitForTimeout(300);
    const pdfBuffer = await page.pdf({ format: "A4", printBackground: true });

    // Timestamped so a regeneration (re-score, or a retried job) never collides
    // with a PDF already generated for this same report — Asset.key is unique,
    // and a bare `${reportId}.pdf` key would fail every regeneration after the
    // first with a unique-constraint error, leaving the report stuck pending.
    const key = payload.lang
      ? `reports/${payload.reportId}-${payload.lang}-${Date.now()}.pdf`
      : `reports/${payload.reportId}-${Date.now()}.pdf`;
    await storage.putObject(key, pdfBuffer, "application/pdf");
    const asset = await prisma.asset.create({
      data: { key, contentType: "application/pdf", sizeBytes: pdfBuffer.byteLength, kind: "report_pdf" },
    });

    if (payload.lang === "hi") {
      await prisma.report.update({ where: { id: payload.reportId }, data: { pdfAssetIdHi: asset.id, hindiPdfStatus: "ready" } });
    } else {
      await prisma.report.update({ where: { id: payload.reportId }, data: { pdfAssetId: asset.id, status: "ready" } });
    }
  } finally {
    await browser.close();
  }
}
