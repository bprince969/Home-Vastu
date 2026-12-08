import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { PlanSchema } from "@/lib/vastu/plan-schema";

const schema = z.object({
  plan: PlanSchema.optional(),
  confirmed: z.boolean().optional(),
  directionDegrees: z.number().min(0).max(359.9).optional(),
  directionLabel: z.string().max(10).optional(),
  directionMethod: z.enum(["manual", "compass"]).optional(),
  directionStability: z.enum(["stable", "unstable"]).optional(),
  slopeDirectionDegrees: z.number().min(0).max(359.9).optional(),
  slopeDirectionLabel: z.string().max(10).optional(),
  contactName: z.string().max(120).optional(),
  contactPhone: z.string().max(20).optional(),
  // The email field is optional in the UI, so a blank input sends "" rather
  // than omitting the key — treat that the same as not provided.
  contactEmail: z.preprocess((v) => (v === "" ? undefined : v), z.string().email().max(160).optional()),
  consentMarketing: z.boolean().optional(),
  step: z.enum(["upload", "confirm", "direction", "contact", "done"]).optional(),
  language: z.enum(["en", "hi"]).optional(),
  comparisonGroupId: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid draft update" }, { status: 400 });
  }

  const { plan, ...rest } = parsed.data;
  const draft = await prisma.draft
    .update({ where: { id }, data: { ...rest, planJson: plan ? JSON.stringify(plan) : undefined } })
    .catch(() => null);
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });

  return NextResponse.json({ draft });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const draft = await prisma.draft.findUnique({ where: { id }, include: { planAsset: true } });
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });

  const previewUrl = draft.planAsset ? await storage.getSignedUrl(draft.planAsset.key, 3600) : null;
  return NextResponse.json({ draft, previewUrl });
}
