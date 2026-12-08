import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

/**
 * Server-only — the Admin SDK service account is a real secret (unlike the
 * public web config in client.ts) and must never reach the browser bundle.
 * This file is only ever imported from API routes under /api/admin/push.
 */
function adminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
  );
}

let app: App | null = null;

function getAdminApp(): App | null {
  if (!adminConfigured()) return null;
  if (app) return app;
  app =
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // .env can't hold a real newline inside quotes, so the private key is
        // stored with literal "\n" sequences and un-escaped here.
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
    });
  return app;
}

export function isPushSendConfigured(): boolean {
  return adminConfigured();
}

export type PushSendResult = { sent: number; invalidTokens: string[] };

/** Broadcasts one notification to every token given, in batches of 500 (Firebase's own multicast limit). */
export async function sendPushToTokens(tokens: string[], title: string, body: string, url = "/"): Promise<PushSendResult> {
  const adminApp = getAdminApp();
  if (!adminApp || tokens.length === 0) return { sent: 0, invalidTokens: [] };

  const messaging = getMessaging(adminApp);
  const invalidTokens: string[] = [];
  let sent = 0;

  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500);
    const res = await messaging.sendEachForMulticast({
      tokens: batch,
      notification: { title, body },
      data: { url },
    });
    sent += res.successCount;
    res.responses.forEach((r, idx) => {
      const code = r.error?.code;
      if (code === "messaging/invalid-registration-token" || code === "messaging/registration-token-not-registered") {
        invalidTokens.push(batch[idx]);
      }
    });
  }

  return { sent, invalidTokens };
}
