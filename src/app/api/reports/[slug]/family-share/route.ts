import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateReportSlug } from "@/lib/id";

/** §12 — a read-only, revocable link a buyer can send to family. Creates one if none active exists yet. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { familyShares: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const active = report.familyShares.find((f) => !f.revoked);
  if (active) return NextResponse.json({ slug: active.slug });

  const share = await prisma.familyShare.create({ data: { reportId: report.id, slug: generateReportSlug() } });
  return NextResponse.json({ slug: share.slug });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { familyShares: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  const active = report.familyShares.find((f) => !f.revoked);
  return NextResponse.json({ slug: active?.slug ?? null });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { familyShares: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  await prisma.familyShare.updateMany({ where: { reportId: report.id, revoked: false }, data: { revoked: true } });
  return NextResponse.json({ ok: true });
}
