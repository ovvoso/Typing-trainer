import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";
type Size = "md" | "lg";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Icône placée avant le libellé (décorative). */
  icon?: ReactNode;
  block?: boolean;
}

const VARIANTS: Readonly<Record<Variant, string>> = {
  primary:
    "press bg-accent text-on-accent [--press:color-mix(in_oklab,var(--color-accent),black_30%)] hover:brightness-105",
  secondary:
    "press border-2 border-border bg-surface text-text hover:bg-border/40",
  danger:
    "press bg-error text-bg [--press:color-mix(in_oklab,var(--color-error),black_35%)] hover:brightness-105",
  ghost: "text-subtle hover:bg-surface hover:text-text",
};

const SIZES: Readonly<Record<Size, string>> = {
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-13 px-6 text-base",
};

/**
 * Bouton du design system : libellé court en capitales, relief qui
 * s'enfonce au clic (variantes pleines). Hauteur minimale de 44 px (cible
 * tactile recommandée).
 */
export function Button({
  variant = "primary",
  size = "md",
  icon,
  block = false,
  className = "",
  type = "button",
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-extrabold tracking-wide uppercase disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${block ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
