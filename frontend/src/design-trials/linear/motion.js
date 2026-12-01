// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Design trial B's motion presets for framer-motion, timed from linear.app's CSS
//   (docs/design-refs/linear/README.md, "Motion")
// Key Interface/Contract: `useMotion()` returns the presets below, or instant versions when the user prefers reduced motion,
//   so callers spread them onto motion components without checking the setting themselves.

import { useReducedMotion } from 'framer-motion';

export const EASE_OUT = [0.25, 0.46, 0.45, 0.94]; // ease-out-quad: hovers and reveals
export const EASE_PANEL = [0.32, 0.72, 0, 1]; // soft spring-like settle: panels and drawers

const PRESETS = {
  // Results sharpen and slide in: blur 6px -> 0, 8px -> 0, 0.16 s.
  reveal: {
    initial: { opacity: 0, y: 8, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: 0.16, ease: EASE_OUT },
  },
  // Later blocks of the same result follow a beat behind the first.
  revealLater: {
    initial: { opacity: 0, y: 8, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: 0.16, ease: EASE_OUT, delay: 0.06 },
  },
  // A group of the history list opening or closing.
  collapse: {
    initial: { height: 0, opacity: 0 },
    animate: { height: 'auto', opacity: 1 },
    exit: { height: 0, opacity: 0 },
    transition: { duration: 0.25, ease: EASE_OUT },
  },
  // The status dot of a newly added history row.
  dotIn: {
    initial: { scale: 0 },
    animate: { scale: 1 },
    transition: { duration: 0.25, ease: EASE_OUT },
  },
  // Mobile menu drawer from the left, and its backdrop.
  drawer: {
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '-100%' },
    transition: { duration: 0.7, ease: EASE_PANEL },
  },
  backdrop: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.25, ease: EASE_OUT },
  },
};

// Same end states, no movement: content appears at once.
const INSTANT = Object.fromEntries(
  Object.entries(PRESETS).map(([name, p]) => [name, { initial: false, animate: p.animate, exit: p.exit, transition: { duration: 0 } }]),
);

export function useMotion() {
  return useReducedMotion() ? INSTANT : PRESETS;
}
