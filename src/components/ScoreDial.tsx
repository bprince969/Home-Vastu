"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useState } from "react";

export function ScoreDial({
  score,
  label,
  size = 180,
  ringColor = "var(--saffron)",
  disableAnimation = false,
}: {
  score: number;
  label?: string;
  size?: number;
  ringColor?: string;
  /** The PDF/print job snapshots the page once, right after load — with the
   * count-up animation left running, it captures whatever mid-animation
   * number happened to be on screen at that instant, not the real score. */
  disableAnimation?: boolean;
}) {
  const radius = size / 2 - 14;
  const circumference = 2 * Math.PI * radius;
  const progress = useMotionValue(disableAnimation ? score : 0);
  const [animatedDisplay, setAnimatedDisplay] = useState(0);
  const display = disableAnimation ? score : animatedDisplay;
  const dashOffset = useTransform(progress, (v) => circumference * (1 - v / 100));

  useEffect(() => {
    if (disableAnimation) {
      progress.set(score); // keeps the ring in sync if `score` ever changes with no animation to drive it
      return;
    }
    const controls = animate(progress, score, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setAnimatedDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [score, progress, disableAnimation]);

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--gold)" strokeOpacity={0.2} strokeWidth={10} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset: dashOffset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[40px] leading-none text-ink">{display}</span>
        <span className="text-sm text-ink-soft">/100</span>
      </div>
      {label ? <p className="mt-3 text-center text-[15px] font-medium text-ink">{label}</p> : null}
    </div>
  );
}
