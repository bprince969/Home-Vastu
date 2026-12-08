"use client";

import { motion } from "framer-motion";

/**
 * Wraps a report section so it eases in as the page scrolls to it, instead
 * of every section just appearing flat and static. Disabled for the print
 * job (`disableMotion`) — a headless Playwright screenshot never scrolls,
 * so an un-triggered `whileInView` would leave the PDF blank there.
 */
export function FadeInSection({
  children,
  className = "",
  disableMotion = false,
}: {
  children: React.ReactNode;
  className?: string;
  disableMotion?: boolean;
}) {
  if (disableMotion) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
