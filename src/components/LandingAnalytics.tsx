"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics/track";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "gbraid", "wbraid"];

/** Fires the landing_view funnel event once and stashes UTM/click ids for the draft created later in /start. */
export function LandingAnalytics() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const value = params.get(key);
      if (value) utm[key] = value;
    }
    if (Object.keys(utm).length > 0) {
      sessionStorage.setItem("vs_utm", JSON.stringify(utm));
    }

    // §12 referrals — 30-day attribution cookie, applied automatically at checkout.
    const ref = params.get("ref");
    if (ref) {
      document.cookie = `vs_ref=${encodeURIComponent(ref)}; path=/; max-age=${60 * 60 * 24 * 30}`;
    }

    trackEvent("landing_view", utm);
  }, []);

  return null;
}
