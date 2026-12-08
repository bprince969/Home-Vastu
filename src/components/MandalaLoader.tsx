"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MESSAGES: { en: string; hi: string }[] = [
  { en: "Reading your plan…", hi: "आपका प्लान पढ़ा जा रहा है…" },
  { en: "Finding the centre of your home…", hi: "आपके घर का केंद्र खोजा जा रहा है…" },
  { en: "Checking 8 directions…", hi: "8 दिशाओं की जांच हो रही है…" },
];

/** §10.3.4 — a mandala that draws itself line by line while the AI reads the plan. */
export function MandalaLoader() {
  const { lang } = useLanguage();
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setMessageIndex((i) => (i + 1) % MESSAGES.length), 1800);
    return () => clearInterval(interval);
  }, []);

  const rings = [0.98, 0.8, 0.62, 0.44];
  const petals = 12;

  return (
    <div className="flex flex-col items-center gap-6 py-10">
      <svg viewBox="0 0 200 200" width={180} height={180} style={{ color: "var(--gold)" }}>
        <g fill="none" stroke="currentColor" strokeWidth={0.8}>
          {rings.map((r, i) => {
            const circumference = 2 * Math.PI * r * 90;
            return (
              <motion.circle
                key={r}
                cx={100}
                cy={100}
                r={r * 90}
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference, opacity: 0 }}
                animate={{ strokeDashoffset: 0, opacity: 0.6 }}
                transition={{ duration: 1.2, delay: i * 0.2, ease: "easeInOut", repeat: Infinity, repeatDelay: 1.5 }}
              />
            );
          })}
          {Array.from({ length: petals }).map((_, i) => {
            const angle = (i / petals) * 2 * Math.PI;
            const x = Math.round((100 + Math.cos(angle) * 90) * 1000) / 1000;
            const y = Math.round((100 + Math.sin(angle) * 90) * 1000) / 1000;
            return (
              <motion.line
                key={i}
                x1={100}
                y1={100}
                x2={x}
                y2={y}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.5, 0] }}
                transition={{ duration: 1.5, delay: 0.8 + i * 0.05, repeat: Infinity, repeatDelay: 2.3 }}
              />
            );
          })}
        </g>
      </svg>
      <motion.p
        key={messageIndex}
        className="text-sm text-ink-soft"
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {lang === "hi" ? MESSAGES[messageIndex].hi : MESSAGES[messageIndex].en}
      </motion.p>
    </div>
  );
}
