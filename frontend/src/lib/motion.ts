import type { Variants } from "motion/react";

/** The house easing, shared with the home page: quick start, long soft settle. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Page enter: the route container fades in and releases its panels one
 * after another. Panels and page headers use `rise` and inherit the timing.
 */
export const pageEnter: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.25, when: "beforeChildren", staggerChildren: 0.07 },
  },
};

export const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
