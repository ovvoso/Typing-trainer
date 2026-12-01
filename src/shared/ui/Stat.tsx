import type { ReactNode } from "react";

interface Props {
  label: string;
  value: string | number;
  /** Icône colorée (décorative). */
  icon?: ReactNode;
  highlight?: boolean;
}

/** Chiffre clé, avec son icône et son libellé. */
export function Stat({ label, value, icon, highlight }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-border p-3 sm:p-4">
      {icon && <span className="shrink-0">{icon}</span>}
      <div className="flex min-w-0 flex-col">
        <span
          className={`text-xl leading-tight font-black tabular-nums sm:text-2xl ${highlight ? "text-accent-ink" : "text-text"}`}
        >
          {value}
        </span>
        <span className="truncate text-sm font-semibold text-subtle">
          {label}
        </span>
      </div>
    </div>
  );
}
