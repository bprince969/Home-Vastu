import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { EVENT_NAMES } from "@/lib/analytics/events";

const schema = z.object({
  sessionId: z.string().min(1).max(100),
  name: z.enum(EVENT_NAMES),
  props: z.record(z.string(), z.unknown()).optional(),
  utm: z.record(z.string(), z.string()).optional(),
  draftId: z.string().optional(),
  orderId: z.string().optional(),
});

// Simple in-memory rate limit per session, good enough for a single-instance Phase 1.
const recent = new Map<string, number>();
const WINDOW_MS = 1000;
const MAX_PER_WINDOW = 10;

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }
  const { sessionId, name, props, utm, draftId, orderId } = parsed.data;

  const now = Date.now();
  const last = recent.get(sessionId) ?? 0;
  if (now - last < WINDOW_MS / MAX_PER_WINDOW) {
    return NextResponse.json({ ok: true }); // silently drop, don't error the client
  }
  recent.set(sessionId, now);

  await prisma.event.create({
    data: {
      sessionId,
      name,
      draftId,
      orderId,
      props: props ? JSON.stringify(props) : null,
      utm: utm ? JSON.stringify(utm) : null,
    },
  });

  return NextResponse.json({ ok: true });
}
