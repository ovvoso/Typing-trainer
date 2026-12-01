import { useMemo, useSyncExternalStore } from "react";

/** Pages de l'application. */
export const ROUTES = [
  "lessons",
  "practice",
  "stats",
  "settings",
  "profile",
  "review",
  "certificate",
  "badges",
  "leagues",
] as const;
export type Route = (typeof ROUTES)[number];

/** Barre latérale (tablette et ordinateur), dans l'ordre d'affichage. */
export const NAV_ROUTES = [
  "lessons",
  "practice",
  "leagues",
  "review",
  "certificate",
  "badges",
  "stats",
  "profile",
  "settings",
] as const satisfies readonly Route[];

/** Onglets du bas (mobile) ; les autres pages sont dans le menu « Plus ». */
export const TAB_ROUTES = [
  "lessons",
  "practice",
  "leagues",
  "badges",
] as const satisfies readonly Route[];

export const MORE_ROUTES = NAV_ROUTES.filter(
  (route) => !(TAB_ROUTES as readonly Route[]).includes(route),
);

/** Adresse de chaque onglet (`#/lecons`, …) : un rechargement garde l'onglet. */
const HASHES: Readonly<Record<Route, string>> = {
  practice: "#/entrainement",
  lessons: "#/lecons",
  stats: "#/statistiques",
  settings: "#/reglages",
  profile: "#/profil",
  review: "#/revision",
  certificate: "#/certificat",
  badges: "#/badges",
  leagues: "#/ligues",
};

export const DEFAULT_ROUTE: Route = "lessons";

/** Onglet et, dans l'onglet Leçons, la leçon ouverte (`#/lecons/l4`). */
export interface AppLocation {
  route: Route;
  lessonId: string | null;
}

export function parseHash(hash: string): AppLocation {
  const lessons = `${HASHES.lessons}/`;
  if (hash.startsWith(lessons) && hash.length > lessons.length) {
    return {
      route: "lessons",
      lessonId: decodeURIComponent(hash.slice(lessons.length)),
    };
  }
  const route = ROUTES.find((r) => HASHES[r] === hash) ?? DEFAULT_ROUTE;
  return { route, lessonId: null };
}

export function routeFromHash(hash: string): Route {
  return parseHash(hash).route;
}

export function hrefFor(route: Route, lessonId?: string): string {
  return lessonId === undefined
    ? HASHES[route]
    : `${HASHES.lessons}/${encodeURIComponent(lessonId)}`;
}

/** Marque les entrées d'historique ajoutées par l'app (retour possible). */
interface HistoryState {
  pushed?: boolean;
}

/**
 * Change d'adresse sans recharger. `replace` remplace l'entrée courante de
 * l'historique (ex. leçon suivante) au lieu d'en ajouter une.
 */
export function navigate(href: string, replace = false): void {
  const state: HistoryState = { pushed: true };
  if (replace) {
    window.history.replaceState(window.history.state, "", href);
  } else {
    window.history.pushState(state, "", href);
  }
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/**
 * Revient à l'écran précédent s'il appartient à l'app (le bouton « précédent »
 * du navigateur reste cohérent), sinon remplace l'adresse par `fallback`.
 */
export function goBack(fallback: string): void {
  const state = window.history.state as HistoryState | null;
  if (state?.pushed === true) {
    window.history.back();
  } else {
    navigate(fallback, true);
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
  };
}

function getHash(): string {
  return window.location.hash;
}

/** Adresse courante, synchronisée (boutons précédent/suivant compris). */
export function useAppLocation(): AppLocation {
  const hash = useSyncExternalStore(subscribe, getHash);
  return useMemo(() => parseHash(hash), [hash]);
}
