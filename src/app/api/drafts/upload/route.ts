import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { detectFileType, pdfFirstPageToImage, processPlanImage } from "@/lib/upload";
import { analyzePlanImage } from "@/lib/vastu/analyze";

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid form data" }, { status: 400 });

  const file = form.get("file");
  const draftId = form.get("draftId")?.toString() || undefined;
  const mode = form.get("mode")?.toString() || "home";
  const campaignSlug = form.get("campaignSlug")?.toString() || undefined;
  const utm = form.get("utm")?.toString() || undefined;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File is too large" }, { status: 413 });
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const kind = detectFileType(inputBuffer);
  if (!kind) {
    return NextResponse.json({ error: "Unsupported file type — upload a photo, screenshot or PDF." }, { status: 415 });
  }

  const draft = draftId
    ? await prisma.draft.findUnique({ where: { id: draftId } })
    : await prisma.draft.create({ data: { mode: mode as never, campaignSlug, utm, step: "upload" } });

  if (!draft) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  // Everything downstream only ever deals with one image — a PDF's first
  // page is rendered to an image once, here, and the PDF bytes are discarded.
  const rasterSource = kind === "pdf" ? await pdfFirstPageToImage(inputBuffer) : inputBuffer;
  const buffer = await processPlanImage(rasterSource);
  const contentType = "image/webp";
  const assetKey = `plans/${draft.id}/${Date.now()}.webp`;

  await storage.putObject(assetKey, buffer, contentType);
  const asset = await prisma.asset.create({
    data: { key: assetKey, contentType, sizeBytes: buffer.byteLength, kind: "plan_photo" },
  });

  const analysis = await analyzePlanImage(buffer, contentType, { draftId: draft.id });

  const updated = await prisma.draft.update({
    where: { id: draft.id },
    data: { planAssetId: asset.id, planJson: JSON.stringify(analysis.plan), confirmed: false, step: "confirm" },
  });

  const previewUrl = await storage.getSignedUrl(assetKey, 3600);

  return NextResponse.json({
    draftId: updated.id,
    assetId: asset.id,
    previewUrl,
    plan: analysis.plan,
    overallConfidence: analysis.overallConfidence,
    aiAvailable: analysis.aiAvailable,
    suggestGridEditor: analysis.suggestGridEditor,
  });
}
