import type { ChapterColor } from "./catalog";

/** Couleur de chaque chapitre (jeton du design system). */
export const CHAPTER_COLORS: Readonly<Record<ChapterColor, string>> = {
  green: "var(--color-success)",
  blue: "var(--color-info)",
  purple: "var(--color-purple)",
  pink: "var(--color-pink)",
  orange: "var(--color-streak)",
  teal: "var(--color-teal)",
  indigo: "var(--color-indigo)",
  red: "var(--color-red)",
  yellow: "var(--color-yellow)",
};
