import type { ReactNode } from "react";
import { RouteIcon } from "./icons";
import { hrefFor, ROUTES, type Route } from "./routes";

const LABELS: Readonly<Record<Route, string>> = {
  practice: "Entraînement",
  lessons: "Leçons",
  stats: "Statistiques",
  settings: "Réglages",
};

interface Props {
  route: Route;
  /** Indicateur affiché à droite (objectif du jour). */
  aside: ReactNode;
}

export function Header({ route, aside }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <a
        href={hrefFor("practice")}
        className="flex items-center gap-2 text-xl"
        aria-label="frappe, retour à l'entraînement"
      >
        <span className="text-accent" aria-hidden="true">
          ⌨
        </span>
        <span className="font-semibold text-text">frappe</span>
      </a>

      <nav
        aria-label="Sections"
        className="order-last flex w-full gap-1 rounded-xl bg-surface p-1 sm:order-none sm:w-auto"
      >
        {ROUTES.map((r) => {
          const active = r === route;
          return (
            <a
              key={r}
              href={hrefFor(r)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors sm:flex-none ${
                active ? "bg-bg text-accent" : "text-subtle hover:text-text"
              }`}
            >
              <RouteIcon route={r} />
              <span className="sr-only md:not-sr-only">{LABELS[r]}</span>
            </a>
          );
        })}
      </nav>

      {aside}
    </header>
  );
}
