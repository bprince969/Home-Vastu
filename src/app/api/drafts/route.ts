import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Creates a bare draft with no uploaded plan yet — used by the "draw it yourself" grid editor path. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const mode = body.mode ?? "home";
  const campaignSlug = body.campaignSlug ?? undefined;
  const utm = body.utm ?? undefined;

  const draft = await prisma.draft.create({ data: { mode, campaignSlug, utm, step: "upload" } });
  return NextResponse.json({ draftId: draft.id });
}
