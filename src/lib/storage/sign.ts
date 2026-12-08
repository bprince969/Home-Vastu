import { createHmac, timingSafeEqual } from "crypto";

function secret(): string {
  const s = process.env.STORAGE_SIGNING_SECRET;
  if (!s) throw new Error("STORAGE_SIGNING_SECRET is not set");
  return s;
}

function sign(key: string, expiresAt: number): string {
  return createHmac("sha256", secret()).update(`${key}:${expiresAt}`).digest("base64url");
}

/** Mimics an S3 presigned URL's semantics without an external provider. */
export function signStorageUrl(key: string, expirySeconds = 600): string {
  const expiresAt = Date.now() + expirySeconds * 1000;
  const sig = sign(key, expiresAt);
  const path = key.split("/").map(encodeURIComponent).join("/");
  return `/api/storage/${path}?exp=${expiresAt}&sig=${sig}`;
}

export function verifyStorageUrl(key: string, expiresAtRaw: string | null, sigRaw: string | null): boolean {
  if (!expiresAtRaw || !sigRaw) return false;
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;

  const expected = sign(key, expiresAt);
  const a = Buffer.from(expected);
  const b = Buffer.from(sigRaw);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
