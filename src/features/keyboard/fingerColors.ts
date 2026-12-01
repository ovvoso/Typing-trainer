import type { Finger } from "./layout";

/** Couleur par doigt (mêmes couleurs pour les deux mains). */
export const FINGER_COLORS: Readonly<Record<Finger, string>> = {
  "left-pinky": "var(--color-finger-pinky)",
  "left-ring": "var(--color-finger-ring)",
  "left-middle": "var(--color-finger-middle)",
  "left-index": "var(--color-finger-index)",
  thumb: "var(--color-finger-thumb)",
  "right-index": "var(--color-finger-index)",
  "right-middle": "var(--color-finger-middle)",
  "right-ring": "var(--color-finger-ring)",
  "right-pinky": "var(--color-finger-pinky)",
};
