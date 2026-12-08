"use client";

import { AnimatePresence, motion } from "framer-motion";

export function BottomSheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 max-h-[75vh] overflow-y-auto rounded-t-[var(--radius-lg)] bg-bg p-5 pb-8 shadow-[0_-12px_40px_-10px_rgba(0,0,0,0.3)]"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 300 }}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-gold/40" />
            {children}
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
