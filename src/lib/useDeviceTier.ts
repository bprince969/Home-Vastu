"use client";

import { useEffect, useState } from "react";

export type DeviceTier = "A" | "B" | "C";

const STORAGE_KEY = "device-tier-v1";

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

async function probeFps(): Promise<number> {
  return new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    function tick() {
      frames += 1;
      const elapsed = performance.now() - start;
      if (elapsed < 1000) {
        requestAnimationFrame(tick);
      } else {
        resolve((frames / elapsed) * 1000);
      }
    }
    requestAnimationFrame(tick);
  });
}

async function detectTier(): Promise<DeviceTier> {
  try {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return "C";

    const nav = navigator as NavigatorExtras;
    const memory = nav.deviceMemory ?? 4;
    const cores = nav.hardwareConcurrency ?? 4;
    const saveData = nav.connection?.saveData ?? false;
    const effectiveType = nav.connection?.effectiveType ?? "4g";
    const slowNetwork = saveData || effectiveType === "2g" || effectiveType === "slow-2g";

    if (memory <= 2 || cores <= 2 || slowNetwork) return "C";

    const fps = await probeFps();
    if (fps < 30) return "C";
    if (memory < 4 || cores < 4 || fps < 50) return "B";
    return "A";
  } catch {
    return "B";
  }
}

function readCachedTier(): DeviceTier | null {
  try {
    const cached = sessionStorage.getItem(STORAGE_KEY) as DeviceTier | null;
    return cached === "A" || cached === "B" || cached === "C" ? cached : null;
  } catch {
    return null; // sessionStorage unavailable (private mode etc.)
  }
}

/** §17 dev toggle: `?tier=A|B|C` in the URL forces a tier, for testing each render path without matching hardware. */
function readForcedTier(): DeviceTier | null {
  const forced = new URLSearchParams(window.location.search).get("tier");
  return forced === "A" || forced === "B" || forced === "C" ? forced : null;
}

/**
 * §10.5: A = full 3D, B = SVG/CSS 3D + 2D plan (no WebGL), C / reduced
 * motion = static visuals. Cached in sessionStorage so we only probe once.
 *
 * Always starts at "B" — the server has no access to sessionStorage, the
 * URL's `?tier=` override, or navigator/connection info, so starting
 * anywhere else would make the client's first render disagree with the
 * server-rendered HTML (a hydration mismatch). The real tier is applied a
 * moment later, after mount.
 */
export function useDeviceTier(): DeviceTier {
  const [tier, setTier] = useState<DeviceTier>("B");

  useEffect(() => {
    // Synchronous setState here is intentional: this corrects the SSR-safe
    // "B" default to the real tier using browser-only signals (URL, session
    // storage) the server could never have rendered correctly anyway.
    const forced = readForcedTier();
    if (forced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTier(forced);
      return;
    }

    const cached = readCachedTier();
    if (cached) {
      setTier(cached);
      return;
    }

    let cancelled = false;
    detectTier().then((detected) => {
      if (cancelled) return;
      setTier(detected);
      try {
        sessionStorage.setItem(STORAGE_KEY, detected);
      } catch {
        // ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return tier;
}
