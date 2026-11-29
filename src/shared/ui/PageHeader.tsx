import type { ReactNode } from "react";

interface Props {
  title: string;
  description?: ReactNode;
  /** Contenu aligné à droite (actions, indicateurs). */
  aside?: ReactNode;
}

/** Titre de page commun à tous les onglets. */
export function PageHeader({ title, description, aside }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-text">{title}</h1>
        {description && <p className="text-sm text-subtle">{description}</p>}
      </div>
      {aside}
    </div>
  );
}
