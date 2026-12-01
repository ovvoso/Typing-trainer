import type { CSSProperties, ReactNode } from "react";

/** Tuile de résultat : bandeau coloré et grande valeur. */
export function Tile({
  label,
  value,
  icon,
  color,
  delay,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  color: string;
  delay: number;
}) {
  return (
    <div
      className="flex min-w-0 flex-1 animate-pop flex-col overflow-hidden rounded-2xl border-2 bg-[var(--tile)] text-center"
      style={
        {
          "--tile": color,
          borderColor: color,
          animationDelay: `${delay}ms`,
        } as CSSProperties
      }
    >
      <span className="px-2 py-1 text-xs font-extrabold tracking-wider text-on-bright uppercase">
        {label}
      </span>
      <span className="flex flex-1 items-center justify-center gap-2 rounded-t-xl bg-surface px-2 py-3 text-lg font-black whitespace-nowrap text-text tabular-nums sm:text-2xl">
        <span className="hidden sm:inline" style={{ color }}>
          {icon}
        </span>
        {value}
      </span>
    </div>
  );
}
