import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  token: z.string().min(20),
  lang: z.enum(["en", "hi"]).optional(),
});

/** Called once the browser grants notification permission and hands back an FCM token (see NotificationPrompt.tsx). */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });

  const { token, lang } = parsed.data;
  const userAgent = req.headers.get("user-agent") ?? undefined;

  await prisma.pushSubscription.upsert({
    where: { token },
    create: { token, lang, userAgent },
    update: { lang, userAgent, lastSeenAt: new Date(), disabledAt: null },
  });

  return NextResponse.json({ ok: true });
}
