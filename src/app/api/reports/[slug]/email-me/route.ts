import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendReportReadyEmail } from "@/lib/email";

/** §5.2 in-app-browser fallback: if a direct download doesn't work, re-send the report link by email. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await prisma.report.findUnique({ where: { slug }, include: { order: true } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  if (!report.order.buyerEmail) return NextResponse.json({ error: "No email on file for this order" }, { status: 400 });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await sendReportReadyEmail(report.order.buyerEmail, report.order.buyerName ?? undefined, `${siteUrl}/r/${slug}`);

  return NextResponse.json({ ok: true });
}
