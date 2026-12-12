import { useId, type ReactNode } from "react";

interface Props {
  title?: string;
  /** Icône affichée avant le titre (décorative). */
  icon?: ReactNode;
  description?: ReactNode;
  /** Contenu aligné à droite du titre (action, valeur). */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Bloc de contenu bordé, avec un titre facultatif. */
export function Card({
  title,
  icon,
  description,
  aside,
  children,
  className = "",
}: Props) {
  // Le titre nomme la section (repère pour les lecteurs d'écran).
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={`flex flex-col gap-4 rounded-3xl border-2 border-border bg-surface p-5 sm:p-6 ${className}`}
    >
      {(title ?? description) && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            {title && (
              <h2
                id={titleId}
                className="flex items-center gap-2 text-lg font-extrabold text-text"
              >
                {icon}
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-subtle">{description}</p>
            )}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
