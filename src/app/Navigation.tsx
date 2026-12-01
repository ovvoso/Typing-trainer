import type { ReactNode } from "react";
import {
  ChartColumn,
  Keyboard,
  Map as MapIcon,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { hrefFor, NAV_ROUTES, type Route } from "./routes";

const ITEMS: Readonly<
  Record<(typeof NAV_ROUTES)[number], { label: string; Icon: LucideIcon }>
> = {
  practice: { label: "Entraînement", Icon: Keyboard },
  lessons: { label: "Leçons", Icon: MapIcon },
  stats: { label: "Statistiques", Icon: ChartColumn },
  settings: { label: "Réglages", Icon: Settings },
};

/** Logo : clavier sur pastille d'accent et nom de l'app. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href={hrefFor("lessons")}
      aria-label="frappe, accueil"
      className="flex items-center gap-2.5"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-on-accent">
        <Keyboard size={24} strokeWidth={2.5} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="text-2xl font-black tracking-tight text-accent-ink">
          frappe
        </span>
      )}
    </a>
  );
}

/** Barre latérale (tablette et ordinateur). */
export function Sidebar({
  route,
  footer,
}: {
  route: Route;
  /** Bas de la barre : accès au compte. */
  footer: ReactNode;
}) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col gap-6 border-r-2 border-border px-3 py-6 md:flex lg:w-64 lg:px-4">
      <div className="flex justify-center lg:justify-start lg:px-3">
        <span className="lg:hidden">
          <Logo compact />
        </span>
        <span className="hidden lg:block">
          <Logo />
        </span>
      </div>
      <nav aria-label="Sections" className="flex flex-1 flex-col gap-2">
        {NAV_ROUTES.map((r) => {
          const { label, Icon } = ITEMS[r];
          const active = r === route;
          return (
            <a
              key={r}
              href={hrefFor(r)}
              aria-current={active ? "page" : undefined}
              title={label}
              className={`flex min-h-13 items-center justify-center gap-4 rounded-2xl border-2 px-3 font-extrabold tracking-wide uppercase transition-colors lg:justify-start ${
                active
                  ? "border-accent/60 bg-accent/10 text-accent-ink"
                  : "border-transparent text-subtle hover:bg-surface hover:text-text"
              }`}
            >
              <Icon size={28} strokeWidth={2.2} aria-hidden="true" />
              <span className="sr-only text-sm lg:not-sr-only">{label}</span>
            </a>
          );
        })}
      </nav>
      {footer}
    </aside>
  );
}

/** Barre d'onglets en bas de l'écran (mobile). */
export function BottomNav({ route }: { route: Route }) {
  return (
    <nav
      aria-label="Sections"
      className="sticky bottom-0 z-20 flex border-t-2 border-border bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV_ROUTES.map((r) => {
        const { label, Icon } = ITEMS[r];
        const active = r === route;
        return (
          <a
            key={r}
            href={hrefFor(r)}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-bold transition-colors ${
              active ? "text-accent-ink" : "text-subtle"
            }`}
          >
            <span
              className={`flex h-9 w-14 items-center justify-center rounded-xl border-2 ${
                active ? "border-accent/60 bg-accent/10" : "border-transparent"
              }`}
            >
              <Icon size={24} strokeWidth={2.2} aria-hidden="true" />
            </span>
            {label}
          </a>
        );
      })}
    </nav>
  );
}
