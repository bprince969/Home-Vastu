import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Seeds a fresh draft from the report's frozen plan/direction so the buyer can edit it before re-scoring. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const draft = await prisma.draft.create({
    data: {
      mode: report.mode,
      planAssetId: report.planAssetId,
      planJson: report.planJson,
      confirmed: true,
      directionDegrees: report.directionDegrees,
      directionLabel: report.directionLabel,
      directionMethod: "manual",
      step: "confirm",
    },
  });

  let previewUrl: string | null = null;
  if (report.planAssetId) {
    const { storage } = await import("@/lib/storage");
    const asset = await prisma.asset.findUnique({ where: { id: report.planAssetId } });
    if (asset) previewUrl = await storage.getSignedUrl(asset.key, 3600).catch(() => null);
  }

  return NextResponse.json({
    draftId: draft.id,
    plan: report.planJson ? JSON.parse(report.planJson) : null,
    previewUrl,
  });
}
