import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ delta: z.number().int() });

/** Admin tops up (or, with a negative delta, corrects) a broker's bulk-credit balance — the manual side of the ~₹999/month plan until real subscription billing exists. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ brokerId: string }> }) {
  const { brokerId } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const broker = await prisma.brokerAccount
    .update({ where: { id: brokerId }, data: { creditBalance: { increment: parsed.data.delta } } })
    .catch(() => null);
  if (!broker) return NextResponse.json({ error: "Broker not found" }, { status: 404 });

  return NextResponse.json({ broker });
}
