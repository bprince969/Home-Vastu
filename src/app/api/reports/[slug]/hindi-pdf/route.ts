import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEntitlements } from "@/lib/entitlements";
import { storage } from "@/lib/storage";
import { triggerJobProcessing } from "@/lib/jobs/process";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { order: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const entitlements = getEntitlements(report.order.packageKey);
  if (!entitlements.hindiPdf) return NextResponse.json({ error: "Hindi PDF is a Complete feature" }, { status: 403 });

  if (report.hindiPdfStatus === "ready" || report.hindiPdfStatus === "pending") {
    return NextResponse.json({ status: report.hindiPdfStatus });
  }

  await prisma.job.create({
    data: { type: "generate_pdf", payload: JSON.stringify({ reportId: report.id, slug: report.slug, lang: "hi" }) },
  });
  await prisma.report.update({ where: { slug }, data: { hindiPdfStatus: "pending" } });
  triggerJobProcessing();

  return NextResponse.json({ status: "pending" });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { pdfAssetHi: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const downloadUrl = report.pdfAssetHi ? await storage.getSignedUrl(report.pdfAssetHi.key, 3600) : null;
  return NextResponse.json({ status: report.hindiPdfStatus ?? null, downloadUrl });
}
