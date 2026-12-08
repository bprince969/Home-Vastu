"use client";

import { useEffect } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { getFirebaseApp, isFirebasePushConfigured, VAPID_KEY } from "@/lib/firebase/client";

const PROMPT_DELAY_MS = 10_000;

async function subscribe(lang: "en" | "hi") {
  const app = getFirebaseApp();
  if (!app) return;

  const { getMessaging, getToken } = await import("firebase/messaging");
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) return;

  await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, lang }),
  }).catch(() => {});
}

/**
 * §growth — 10 seconds after a visitor lands, ask for Chrome notification
 * permission so we can reach them later even if they never upload a plan
 * today. Silently does nothing if Firebase isn't configured, the browser
 * doesn't support push, or permission was already decided (granted or
 * denied) in an earlier visit — browsers refuse to re-prompt after a denial
 * anyway, and there's nothing to show if it's already granted.
 */
export function NotificationPrompt() {
  const { lang } = useLanguage();

  useEffect(() => {
    if (!isFirebasePushConfigured()) return;
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return;

    const timer = setTimeout(async () => {
      try {
        if (Notification.permission === "granted") {
          await subscribe(lang);
          return;
        }
        if (Notification.permission !== "default") return; // "denied" — never re-prompt

        const result = await Notification.requestPermission();
        if (result === "granted") await subscribe(lang);
      } catch {
        // Any failure here (blocked SW registration, no push service in this
        // browser, etc) just means no push for this visitor — never breaks the page.
      }
    }, PROMPT_DELAY_MS);

    return () => clearTimeout(timer);
  }, [lang]);

  return null;
}
