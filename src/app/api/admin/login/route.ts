import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COOKIE, checkAdminPassword, createAdminSessionToken } from "@/lib/auth/admin";

const schema = z.object({ password: z.string().min(1) });

// Basic throttle against brute force — fine for a single-instance Phase 1.
let attempts = 0;
let windowStart = Date.now();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 60_000;

export async function POST(req: NextRequest) {
  if (Date.now() - windowStart > WINDOW_MS) {
    attempts = 0;
    windowStart = Date.now();
  }
  attempts += 1;
  if (attempts > MAX_ATTEMPTS) {
    return NextResponse.json({ error: "Too many attempts, try again shortly" }, { status: 429 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !checkAdminPassword(parsed.data.password)) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createAdminSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
