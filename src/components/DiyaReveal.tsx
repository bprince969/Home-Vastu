"use client";

import { motion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

/** §10.3.5 — a diya lights, then the blur dissolves outward as the report appears. */
export function DiyaReveal({ onDone }: { onDone?: () => void }) {
  const { lang } = useLanguage();

  return (
    <motion.div
      className="flex flex-col items-center gap-4 py-10"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      onAnimationComplete={onDone}
    >
      <motion.div
        className="relative h-20 w-20"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <ellipse cx="50" cy="75" rx="32" ry="12" fill="var(--gold)" opacity={0.3} />
          <path d="M20 70 Q50 95 80 70 Q75 55 50 55 Q25 55 20 70 Z" fill="var(--gold)" />
          <motion.path
            d="M50 50 Q44 30 50 15 Q56 30 50 50 Z"
            fill="var(--saffron)"
            initial={{ opacity: 0, scaleY: 0.3 }}
            animate={{ opacity: 1, scaleY: [0.3, 1.1, 1] }}
            transition={{ delay: 0.3, duration: 0.6 }}
            style={{ transformOrigin: "50px 50px" }}
          />
        </svg>
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(242,154,56,0.5) 0%, transparent 70%)" }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 2.2, opacity: [0, 0.8, 0] }}
          transition={{ delay: 0.3, duration: 1.3, ease: "easeOut" }}
        />
      </motion.div>
      <motion.p
        className="font-display text-xl text-ink"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.6 }}
      >
        {lang === "hi" ? "आपकी रिपोर्ट तैयार है" : "Your report is ready"}
      </motion.p>
    </motion.div>
  );
}
