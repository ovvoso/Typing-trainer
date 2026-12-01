import type { ReactNode } from "react";

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: ReactNode;
  /** Nom accessible, si `label` n'est pas un texte explicite. */
  ariaLabel?: string;
}

interface Props<T extends string | number> {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Choix unique parmi quelques options (groupe de boutons radio). */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className = "",
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`flex gap-1 rounded-2xl border-2 border-border bg-bg p-1 ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.ariaLabel}
            onClick={() => {
              onChange(option.value);
            }}
            className={`flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-bold whitespace-nowrap transition-colors ${
              active
                ? "bg-surface text-accent-ink shadow-[inset_0_0_0_2px_var(--color-border)]"
                : "text-subtle hover:text-text"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
