import { randomBytes } from "crypto";

/** Unguessable slug for /r/[slug] report URLs — not a sequential id. */
export function generateReportSlug(): string {
  return randomBytes(12).toString("base64url");
}
