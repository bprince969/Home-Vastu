import type { Transition, Variants } from "framer-motion";

export const calmTransition: Transition = { duration: 0.9, ease: [0.22, 1, 0.36, 1] };
export const snappyTransition: Transition = { type: "spring", stiffness: 300, damping: 30 };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: calmTransition },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: calmTransition },
};

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: snappyTransition },
};
