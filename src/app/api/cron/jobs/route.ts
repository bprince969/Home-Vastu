import { NextRequest, NextResponse } from "next/server";
import { processPendingJobs } from "@/lib/jobs/process";

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

/**
 * Meant to be hit once a minute by an external scheduler (cron, Upstash
 * QStash, etc). Idempotent: a job already marked `done` is never reprocessed.
 * (`triggerJobProcessing` already runs jobs immediately when they're
 * created — this is the backstop for anything that was missed or failed.)
 */
export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const results = await processPendingJobs();
  return NextResponse.json({ processed: results.length, results });
}
