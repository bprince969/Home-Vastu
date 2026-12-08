import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

/**
 * §12 — generates (or returns the already-generated) share card PNG.
 * Small and fast enough to run inline rather than as a queued Job, unlike
 * the full PDF.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { shareCardAsset: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  if (report.shareCardAsset) {
    const url = await storage.getSignedUrl(report.shareCardAsset.key, 3600);
    return NextResponse.json({ url });
  }

  const { chromium } = await import("playwright");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 540, height: 540 }, deviceScaleFactor: 2 });
    await page.goto(`${siteUrl}/share-card/${slug}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1400); // let the score dial's count-up animation finish
    const buffer = await page.screenshot({ type: "png" });

    const key = `share-cards/${report.id}.png`;
    await storage.putObject(key, buffer, "image/png");
    const asset = await prisma.asset.create({
      data: { key, contentType: "image/png", sizeBytes: buffer.byteLength, kind: "share_card" },
    });
    await prisma.report.update({ where: { id: report.id }, data: { shareCardAssetId: asset.id } });

    const url = await storage.getSignedUrl(key, 3600);
    return NextResponse.json({ url });
  } finally {
    await browser.close();
  }
}
