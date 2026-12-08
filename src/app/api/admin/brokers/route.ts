import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  companyName: z.string().min(1).max(160),
  brandName: z.string().min(1).max(160),
  contactEmail: z.string().email(),
  contactPhone: z.string().max(20).optional(),
  initialCredits: z.number().int().min(0).max(10000).default(0),
});

/** Already behind /api/admin/* auth via proxy.ts. */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid broker request" }, { status: 400 });

  const broker = await prisma.brokerAccount.create({
    data: {
      companyName: parsed.data.companyName,
      brandName: parsed.data.brandName,
      contactEmail: parsed.data.contactEmail,
      contactPhone: parsed.data.contactPhone,
      creditBalance: parsed.data.initialCredits,
      token: randomBytes(16).toString("base64url"),
    },
  });

  return NextResponse.json({ broker });
}

export async function GET() {
  const brokers = await prisma.brokerAccount.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ brokers });
}
