import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ selectedFixes: z.array(z.string()) });

/** Persists the weekend action plan's ticked fixes so the live score sticks on refresh/sharing. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const report = await prisma.report
    .update({ where: { slug }, data: { selectedFixes: JSON.stringify(parsed.data.selectedFixes) } })
    .catch(() => null);
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  return NextResponse.json({ ok: true });
}
