import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const broker = await prisma.brokerAccount.findUnique({
    where: { token },
    include: { orders: { include: { report: true }, orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!broker || !broker.active) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    companyName: broker.companyName,
    brandName: broker.brandName,
    creditBalance: broker.creditBalance,
    orders: broker.orders.map((o) => ({
      id: o.id,
      status: o.status,
      createdAt: o.createdAt,
      reportSlug: o.report?.slug ?? null,
    })),
  });
}
