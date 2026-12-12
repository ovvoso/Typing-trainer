import type { ReactNode } from "react";
import {
  Award,
  BrainCircuit,
  ChartColumn,
  Crown,
  Dumbbell,
  Ellipsis,
  Keyboard,
  Map as MapIcon,
  Medal,
  School,
  Settings,
  Trophy,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useT, type Text } from "../shared/i18n";
import { usePopover } from "../shared/usePopover";
import {
  hrefFor,
  MORE_ROUTES,
  NAV_ROUTES,
  TAB_ROUTES,
  type Route,
} from "./routes";

type NavRoute = (typeof NAV_ROUTES)[number];

const ITEMS: Readonly<Record<NavRoute, { label: Text; Icon: LucideIcon }>> = {
  lessons: { label: { fr: "Leçons", en: "Lessons" }, Icon: MapIcon },
  practice: { label: { fr: "Entraînement", en: "Practice" }, Icon: Keyboard },
  coach: { label: { fr: "Coach", en: "Coach" }, Icon: Dumbbell },
  leagues: { label: { fr: "Ligues", en: "Leagues" }, Icon: Trophy },
  classes: { label: { fr: "Classes", en: "Classes" }, Icon: School },
  review: { label: { fr: "Révision", en: "Review" }, Icon: BrainCircuit },
  certificate: {
    label: { fr: "Test certifié", en: "Certified test" },
    Icon: Award,
  },
  badges: { label: { fr: "Badges", en: "Badges" }, Icon: Medal },
  stats: { label: { fr: "Statistiques", en: "Stats" }, Icon: ChartColumn },
  pro: { label: { fr: "frappe Pro", en: "frappe Pro" }, Icon: Crown },
  profile: { label: { fr: "Profil", en: "Profile" }, Icon: UserRound },
  settings: { label: { fr: "Réglages", en: "Settings" }, Icon: Settings },
};

/** Logo : clavier sur pastille d'accent et nom de l'app. */
export function Logo({ compact = false }: { compact?: boolean }) {
  const t = useT();
  return (
    <a
      href={hrefFor("lessons")}
      aria-label={t({ fr: "frappe, accueil", en: "frappe, home" })}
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
  const t = useT();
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
      <nav
        aria-label="Sections"
        className="-mx-1 flex flex-1 flex-col gap-1.5 overflow-y-auto px-1"
      >
        {NAV_ROUTES.map((r) => {
          const { Icon } = ITEMS[r];
          const label = t(ITEMS[r].label);
          const active = r === route;
          return (
            <a
              key={r}
              href={hrefFor(r)}
              aria-current={active ? "page" : undefined}
              title={label}
              className={`flex min-h-12 shrink-0 items-center justify-center gap-4 rounded-2xl border-2 px-3 font-extrabold tracking-wide uppercase transition-colors lg:justify-start ${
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

const TAB_CLASS =
  "flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-bold transition-colors";

function TabIcon({ Icon, active }: { Icon: LucideIcon; active: boolean }) {
  return (
    <span
      className={`flex h-9 w-14 items-center justify-center rounded-xl border-2 ${
        active ? "border-accent/60 bg-accent/10" : "border-transparent"
      }`}
    >
      <Icon size={24} strokeWidth={2.2} aria-hidden="true" />
    </span>
  );
}

/** Barre d'onglets en bas de l'écran (mobile), avec un menu « Plus ». */
export function BottomNav({ route }: { route: Route }) {
  const t = useT();
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const inMore = (MORE_ROUTES as readonly Route[]).includes(route);

  return (
    <nav
      aria-label="Sections"
      className="sticky bottom-0 z-20 flex border-t-2 border-border bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {TAB_ROUTES.map((r) => {
        const { Icon } = ITEMS[r];
        const label = t(ITEMS[r].label);
        const active = r === route;
        return (
          <a
            key={r}
            href={hrefFor(r)}
            aria-current={active ? "page" : undefined}
            className={`${TAB_CLASS} ${active ? "text-accent-ink" : "text-subtle"}`}
          >
            <TabIcon Icon={Icon} active={active} />
            {label}
          </a>
        );
      })}

      <div ref={ref} className="relative flex flex-1">
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => {
            setOpen(!open);
          }}
          className={`${TAB_CLASS} ${inMore || open ? "text-accent-ink" : "text-subtle"}`}
        >
          <TabIcon Icon={Ellipsis} active={inMore || open} />
          {t({ fr: "Plus", en: "More" })}
        </button>
        {open && (
          <ul className="absolute right-2 bottom-full mb-2 flex w-60 flex-col gap-1 rounded-3xl border-2 border-border bg-bg p-2 shadow-xl">
            {MORE_ROUTES.map((r) => {
              const { Icon } = ITEMS[r];
              const label = t(ITEMS[r].label);
              const active = r === route;
              return (
                <li key={r}>
                  <a
                    href={hrefFor(r)}
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      setOpen(false);
                    }}
                    className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 font-extrabold ${
                      active
                        ? "bg-accent/10 text-accent-ink"
                        : "text-text hover:bg-surface"
                    }`}
                  >
                    <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </nav>
  );
}
