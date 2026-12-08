"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import dynamic from "next/dynamic";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useDeviceTier } from "@/lib/useDeviceTier";
import { Button } from "./Button";
import { DirectionDial } from "./DirectionDial";

const Compass3D = dynamic(() => import("./three/Compass3D"), { ssr: false });

type Phase = "idle" | "needs-permission" | "calibrating" | "reading" | "unstable" | "manual" | "unsupported";

const STABILITY_WINDOW_MS = 2000;
const STABILITY_THRESHOLD_DEG = 15;
const SMOOTHING_SAMPLES = 5;
const CALIBRATION_MS = 3000;

function headingToLabel(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

function detectInitialPhase(): Phase {
  if (typeof window === "undefined") return "idle";
  const supported = "DeviceOrientationEvent" in window || "ondeviceorientationabsolute" in window;
  if (!supported) return "unsupported";
  const needsPermission = typeof (DeviceOrientationEvent as DeviceOrientationEventWithPermission).requestPermission === "function";
  return needsPermission ? "needs-permission" : "calibrating";
}

export function LiveCompass({ onSelect }: { onSelect: (degrees: number, label: string, method: "manual" | "compass", stability: "stable" | "unstable") => void }) {
  const { lang } = useLanguage();
  const [phase, setPhase] = useState<Phase>(detectInitialPhase);
  const [heading, setHeading] = useState<number | null>(null);
  const samples = useRef<number[]>([]);
  const windowSamples = useRef<{ t: number; v: number }[]>([]);
  const calibrationStart = useRef<number | null>(null);

  // Desktop browsers (and any device with no accelerometer/magnetometer)
  // report DeviceOrientationEvent as "supported" but never actually fire it,
  // so "calibrating" would otherwise hang forever with no way out. Fall
  // back to manual automatically if nothing real arrives in time.
  useEffect(() => {
    if (phase !== "calibrating") return;
    const timeout = setTimeout(() => {
      if (calibrationStart.current === null) setPhase("manual");
    }, 4000);
    return () => clearTimeout(timeout);
  }, [phase]);

  useEffect(() => {
    if (phase !== "calibrating" && phase !== "reading" && phase !== "unstable") return;

    function handle(e: DeviceOrientationEvent) {
      const webkitHeading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      const raw = webkitHeading !== undefined ? webkitHeading : e.alpha !== null ? 360 - e.alpha : null;
      if (raw === null) return;

      samples.current = [...samples.current, raw].slice(-SMOOTHING_SAMPLES);
      const smoothed = samples.current.reduce((a, b) => a + b, 0) / samples.current.length;
      setHeading(smoothed);

      const now = Date.now();
      windowSamples.current = [...windowSamples.current, { t: now, v: smoothed }].filter((s) => now - s.t < STABILITY_WINDOW_MS);
      if (windowSamples.current.length >= 3) {
        const values = windowSamples.current.map((s) => s.v);
        const range = Math.max(...values) - Math.min(...values);
        if (calibrationStart.current && now - calibrationStart.current > CALIBRATION_MS) {
          setPhase(range > STABILITY_THRESHOLD_DEG ? "unstable" : "reading");
        }
      }
      if (!calibrationStart.current) calibrationStart.current = now;
    }

    const eventName = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(eventName, handle as EventListener);
    return () => window.removeEventListener(eventName, handle as EventListener);
  }, [phase]);

  async function requestPermission() {
    try {
      const fn = (DeviceOrientationEvent as DeviceOrientationEventWithPermission).requestPermission;
      const result = await fn?.();
      setPhase(result === "granted" ? "calibrating" : "manual");
    } catch {
      setPhase("manual");
    }
  }

  function lockIn() {
    if (heading === null) return;
    onSelect(heading, headingToLabel(heading), "compass", phase === "unstable" ? "unstable" : "stable");
  }

  if (phase === "manual" || phase === "unsupported") {
    return (
      <div className="flex flex-col gap-3">
        {phase === "unsupported" ? (
          <p className="text-center text-sm text-ink-soft">
            {lang === "hi" ? "इस डिवाइस पर कम्पास उपलब्ध नहीं है — दिशा मैन्युअल रूप से चुनें।" : "No compass available on this device — set the direction manually."}
          </p>
        ) : null}
        <DirectionDial onSelect={(degrees, label) => onSelect(degrees, label, "manual", "stable")} />
      </div>
    );
  }

  if (phase === "needs-permission") {
    return (
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="text-[17px] text-ink">
          {lang === "hi" ? "दिशा जानने के लिए कम्पास की अनुमति दें।" : "Allow compass access to read your door's direction."}
        </p>
        <Button onClick={requestPermission}>{lang === "hi" ? "कम्पास चालू करें" : "Enable compass"}</Button>
        <button onClick={() => setPhase("manual")} className="text-sm text-ink-soft underline">
          {lang === "hi" ? "मैन्युअल रूप से सेट करें" : "Set it manually instead"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 p-6">
      {phase === "calibrating" ? (
        <>
          <FigureEightCalibration lang={lang} />
          <button onClick={() => setPhase("manual")} className="text-sm text-ink-soft underline">
            {lang === "hi" ? "मैन्युअल रूप से सेट करें" : "Set it manually instead"}
          </button>
        </>
      ) : (
        <>
          <CompassDial heading={heading ?? 0} />
          {phase === "unstable" ? (
            <p className="max-w-xs text-center text-sm text-alert">
              {lang === "hi"
                ? "धातु के दरवाज़े, ग्रिल या स्विचबोर्ड कम्पास को प्रभावित करते हैं — एक मीटर दूर जाकर कोशिश करें।"
                : "Metal doors, grilles and switchboards disturb compasses — step one metre away and try again."}
            </p>
          ) : (
            <p className="text-sm text-ink-soft">
              {lang === "hi" ? `पढ़ा गया: ${headingToLabel(heading ?? 0)}` : `Reading: ${headingToLabel(heading ?? 0)}`}
            </p>
          )}
          <div className="flex gap-3">
            <Button onClick={lockIn} disabled={heading === null}>
              {lang === "hi" ? "यह दिशा लॉक करें" : "Lock this direction"}
            </Button>
            <button onClick={() => setPhase("manual")} className="text-sm text-ink-soft underline">
              {lang === "hi" ? "मैन्युअल" : "Manual instead"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** §10.5 — tier A gets the 3D brass compass; everything else keeps the flat dial. */
function CompassDial({ heading }: { heading: number }) {
  const tier = useDeviceTier();
  if (tier === "A") {
    return (
      <div className="h-48 w-48">
        <Suspense fallback={<LiveDial heading={heading} />}>
          <Compass3D headingDegrees={heading} />
        </Suspense>
      </div>
    );
  }
  return <LiveDial heading={heading} />;
}

function LiveDial({ heading }: { heading: number }) {
  return (
    <div className="relative flex h-48 w-48 items-center justify-center rounded-full border-2 border-gold/50 bg-surface">
      <div className="absolute inset-3 rounded-full border border-gold/30" />
      {["N", "E", "S", "W"].map((d, i) => (
        <span
          key={d}
          className="absolute text-xs font-semibold text-ink-soft"
          style={{
            top: i === 0 ? 8 : i === 2 ? undefined : "50%",
            bottom: i === 2 ? 8 : undefined,
            left: i === 3 ? 8 : i === 1 ? undefined : "50%",
            right: i === 1 ? 8 : undefined,
            transform: i === 0 || i === 2 ? "translateX(-50%)" : i === 1 || i === 3 ? "translateY(-50%)" : undefined,
          }}
        >
          {d}
        </span>
      ))}
      <div
        className="absolute h-20 w-1 origin-bottom rounded-full bg-saffron"
        style={{ transform: `rotate(${heading}deg)`, bottom: "50%" }}
      />
    </div>
  );
}

function FigureEightCalibration({ lang }: { lang: "en" | "hi" }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-16 w-28 animate-pulse rounded-[50%] border-4 border-gold/50" />
      <p className="text-center text-sm text-ink-soft">
        {lang === "hi" ? "कैलिब्रेट करने के लिए फोन को 8 के आकार में घुमाएं…" : "Move your phone in a figure 8 to calibrate…"}
      </p>
    </div>
  );
}
