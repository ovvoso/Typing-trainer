import type { ReactNode } from "react";

/** Liste d'options groupées, séparées par un filet (style réglages). */
export function List({
  label,
  children,
}: {
  /** Titre de la section, au-dessus de la liste. */
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-extrabold tracking-wider text-subtle uppercase">
        {label}
      </h2>
      <ul className="divide-y-2 divide-border overflow-hidden rounded-3xl border-2 border-border bg-surface">
        {children}
      </ul>
    </section>
  );
}

interface RowProps {
  icon: ReactNode;
  title: string;
  /** Une ligne de détail au plus. */
  detail?: ReactNode;
  /** Commande à droite (interrupteur, bouton, valeur). */
  control?: ReactNode;
  /** Contenu supplémentaire sous la ligne (formulaire, choix). */
  children?: ReactNode;
}

export function ListRow({ icon, title, detail, control, children }: RowProps) {
  return (
    <li className="flex flex-col gap-4 p-4 sm:px-5">
      <div className="flex items-center gap-4">
        {icon}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold text-text">{title}</span>
          {detail && <span className="text-sm text-subtle">{detail}</span>}
        </div>
        {control}
      </div>
      {children}
    </li>
  );
}
