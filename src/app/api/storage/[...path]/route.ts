import { NextRequest, NextResponse } from "next/server";
import { readLocalObject } from "@/lib/storage/local";
import { verifyStorageUrl } from "@/lib/storage/sign";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const key = segments.map(decodeURIComponent).join("/");

  const { searchParams } = new URL(req.url);
  const ok = verifyStorageUrl(key, searchParams.get("exp"), searchParams.get("sig"));
  if (!ok) {
    return NextResponse.json({ error: "Link expired or invalid" }, { status: 403 });
  }

  try {
    const [buffer, asset] = await Promise.all([
      readLocalObject(key),
      prisma.asset.findUnique({ where: { key } }),
    ]);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": asset?.contentType ?? "application/octet-stream",
        "Cache-Control": "private, max-age=0, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
