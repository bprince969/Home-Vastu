"use client";

import { EventName, META_EVENT_MAP } from "./events";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

const SESSION_COOKIE = "vs_sid";

function uuid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getSessionId(): string {
  const existing = document.cookie.split("; ").find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (existing) return existing.split("=")[1];

  const id = uuid();
  document.cookie = `${SESSION_COOKIE}=${id}; path=/; max-age=${60 * 60 * 24 * 30}`;
  return id;
}

function readUtm(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "gbraid", "wbraid"]) {
    const value = params.get(key);
    if (value) utm[key] = value;
  }
  return utm;
}

export async function trackEvent(
  name: EventName,
  props?: Record<string, unknown>,
  ids?: { draftId?: string; orderId?: string }
) {
  const sessionId = getSessionId();
  const utm = readUtm();
  const eventId = `${sessionId}-${name}-${Date.now()}`;

  // Our own Event table — the source of truth for the funnel dashboard.
  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, name, props, utm, eventId, ...ids }),
    keepalive: true,
  }).catch(() => {});

  // Meta Pixel (client-side half of Pixel + CAPI; server sends the matching
  // CAPI call with the same event_id so Meta dedupes).
  const metaEvent = META_EVENT_MAP[name];
  if (metaEvent && window.fbq) {
    window.fbq("track", metaEvent, props, { eventID: eventId });
  }

  // GA4
  if (window.gtag) {
    window.gtag("event", name, { ...props, ...utm });
  }
}
