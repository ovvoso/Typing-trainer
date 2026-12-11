import { useState } from "react";

const CONFETTI_COLORS = [
  "var(--color-success)",
  "var(--color-info)",
  "var(--color-accent)",
  "var(--color-pink)",
  "var(--color-purple)",
  "var(--color-streak)",
];

/** Confettis en CSS (aucune bibliothèque), réduits au minimum si l'utilisateur limite les animations. */
export function Confetti() {
  // Positions tirées une fois pour toutes (pas à chaque rendu).
  const [pieces] = useState(() =>
    Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 1.8 + Math.random() * 1.4,
      size: 6 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      round: i % 3 === 0,
    })),
  );
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`absolute top-0 animate-confetti ${p.round ? "rounded-full" : "rounded-sm"}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.5,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
