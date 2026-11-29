import type { ReactNode } from "react";

interface Props {
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Bloc de contenu sur fond `surface`, avec un titre facultatif. */
export function Card({ title, description, children, className = "" }: Props) {
  return (
    <section
      className={`flex flex-col gap-4 rounded-xl bg-surface p-5 ${className}`}
    >
      {(title ?? description) && (
        <div className="flex flex-col gap-1">
          {title && <h2 className="text-base text-text">{title}</h2>}
          {description && <p className="text-xs text-subtle">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
