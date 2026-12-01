import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Couleur de fond (classe Tailwind), ex. `bg-info`. */
  color: string;
}

/** Icône blanche sur pastille colorée, pour repérer une option d'un coup d'œil. */
export function IconTile({ children, color }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${color}`}
    >
      {children}
    </span>
  );
}
