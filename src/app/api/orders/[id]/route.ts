import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id }, include: { report: true, ownedReferral: true } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  return NextResponse.json({
    status: order.status,
    packageKey: order.packageKey,
    reportSlug: order.report?.slug ?? null,
    referralCode: order.ownedReferral?.code ?? null,
  });
}
