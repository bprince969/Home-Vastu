import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isPushSendConfigured, sendPushToTokens } from "@/lib/firebase/admin";

const schema = z.object({
  title: z.string().min(1).max(80),
  body: z.string().min(1).max(200),
  url: z.string().max(300).optional(),
});

/** Already behind /api/admin/* auth via proxy.ts. Broadcasts to every still-active browser subscription. */
export async function POST(req: NextRequest) {
  if (!isPushSendConfigured()) {
    return NextResponse.json({ error: "Firebase Admin SDK isn't configured (FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY)" }, { status: 400 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid broadcast request" }, { status: 400 });
  const { title, body, url } = parsed.data;

  const subs = await prisma.pushSubscription.findMany({ where: { disabledAt: null }, select: { token: true } });
  const tokens = subs.map((s) => s.token);

  const { sent, invalidTokens } = await sendPushToTokens(tokens, title, body, url);

  if (invalidTokens.length > 0) {
    await prisma.pushSubscription.updateMany({ where: { token: { in: invalidTokens } }, data: { disabledAt: new Date() } });
  }

  return NextResponse.json({ candidates: tokens.length, sent, disabled: invalidTokens.length });
}
