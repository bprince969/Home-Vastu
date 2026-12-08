import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { triggerJobProcessing } from "@/lib/jobs/process";

/** Already behind /api/admin/* auth via proxy.ts. Resets a failed job and retries it immediately. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const job = await prisma.job
    .update({ where: { id: jobId }, data: { status: "pending", attempts: 0, lastError: null, runAfter: new Date() } })
    .catch(() => null);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  triggerJobProcessing();
  return NextResponse.json({ ok: true });
}
