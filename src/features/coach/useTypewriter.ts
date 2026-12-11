import { useEffect, useState } from "react";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Texte qui s'écrit lettre par lettre, comme si Clac le tapait. Affiché
 * d'un coup si l'utilisateur limite les animations.
 */
export function useTypewriter(text: string, delayMs = 400, perChar = 18) {
  const [shown, setShown] = useState(() => ({
    text,
    count: reducedMotion() ? text.length : 0,
  }));
  // Nouveau texte : on repart du début (ajustement pendant le rendu).
  let current = shown;
  if (shown.text !== text) {
    current = { text, count: reducedMotion() ? text.length : 0 };
    setShown(current);
  }
  const done = current.count >= text.length;

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(
      () => {
        setShown((s) => (s.text === text ? { text, count: s.count + 1 } : s));
      },
      current.count === 0 ? delayMs : perChar,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [text, current.count, done, delayMs, perChar]);

  return { visible: text.slice(0, current.count), done };
}
