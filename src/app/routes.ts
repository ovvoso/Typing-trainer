import { useMemo, useSyncExternalStore } from "react";

/** Pages de l'application. */
export const ROUTES = [
  "lessons",
  "practice",
  "coach",
  "coachSession",
  "stats",
  "settings",
  "profile",
  "signIn",
  "review",
  "certificate",
  "badges",
  "leagues",
  "pro",
  "wardrobe",
  "classes",
  /** Liste des parcours métiers (chaque parcours vit dans Leçons). */
  "tracks",
  "terms",
  "sales",
  "privacy",
] as const;
export type Route = (typeof ROUTES)[number];

/** Barre latérale (tablette et ordinateur) : pages toujours visibles. */
export const MAIN_ROUTES = [
  "lessons",
  "practice",
  "coach",
  "leagues",
  "badges",
  "stats",
] as const satisfies readonly Route[];

/** Barre latérale : pages rangées dans le menu « Plus ». */
export const EXTRA_ROUTES = [
  "tracks",
  "certificate",
  "classes",
  "settings",
] as const satisfies readonly Route[];

/** Toutes les pages des menus, dans l'ordre d'affichage. */
export const NAV_ROUTES = [...MAIN_ROUTES, ...EXTRA_ROUTES] as const;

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

export type NavRoute = (typeof NAV_ROUTES)[number];

/**
 * Entrée du menu à mettre en avant pour une page : elle-même, ou la page
 * qui y mène (la révision depuis les statistiques, le profil depuis les
 * réglages).
 */
export function navRouteOf(route: Route): NavRoute | null {
  switch (route) {
    case "review":
      return "stats";
    case "profile":
    case "signIn":
      return "settings";
    case "coachSession":
      return "coach";
    default:
      return (NAV_ROUTES as readonly Route[]).includes(route)
        ? (route as NavRoute)
        : null;
  }
}

/** Adresse de chaque onglet (`#/lecons`, …) : un rechargement garde l'onglet. */
const HASHES: Readonly<Record<Route, string>> = {
  practice: "#/entrainement",
  lessons: "#/lecons",
  coach: "#/coach",
  coachSession: "#/coach/seance",
  stats: "#/statistiques",
  settings: "#/reglages",
  profile: "#/profil",
  signIn: "#/connexion",
  review: "#/revision",
  certificate: "#/certificat",
  badges: "#/badges",
  leagues: "#/ligues",
  pro: "#/pro",
  wardrobe: "#/clac",
  classes: "#/classes",
  tracks: "#/parcours",
  terms: "#/cgu",
  sales: "#/cgv",
  privacy: "#/confidentialite",
};

export const DEFAULT_ROUTE: Route = "lessons";

/** Leçon « liste des parcours métiers » de l'onglet Leçons (`#/lecons/metiers`). */
export const TRACKS_HOME = "metiers";

/**
 * Onglet et, dans l'onglet Leçons, la leçon ouverte (`#/lecons/l4`).
 * `notFound` : l'adresse ne mène à aucune page (onglet inconnu, ou chemin
 * autre que la racine servi par le service worker).
 */
export interface AppLocation {
  route: Route;
  lessonId: string | null;
  notFound: boolean;
  /** Plan Classe : `#/classes/<id>` ou `#/classes/rejoindre/<code>`. */
  sub?: string;
}

/** Chemins de l'app : elle vit à la racine, les pages sont dans le `#`. */
const APP_PATHS = ["/", "/index.html"];

export function parseHash(hash: string, pathname = "/"): AppLocation {
  if (!APP_PATHS.includes(pathname)) {
    return { route: DEFAULT_ROUTE, lessonId: null, notFound: true };
  }
  const lessons = `${HASHES.lessons}/`;
  if (hash.startsWith(lessons) && hash.length > lessons.length) {
    return {
      route: "lessons",
      lessonId: decodeURIComponent(hash.slice(lessons.length)),
      notFound: false,
    };
  }
  const classes = `${HASHES.classes}/`;
  if (hash.startsWith(classes) && hash.length > classes.length) {
    const sub = decodeURIComponent(hash.slice(classes.length)).replace(
      /\/$/,
      "",
    );
    return { route: "classes", lessonId: null, notFound: false, sub };
  }
  // Barre finale tolérée (`#/lecons/`).
  const path = hash.endsWith("/") ? hash.slice(0, -1) : hash;
  const route = ROUTES.find((r) => HASHES[r] === path);
  // Seules les adresses en `#/…` sont des pages : un autre fragment (retour
  // d'un lien de connexion, `#access_token=…`) mène à l'accueil.
  const notFound = route === undefined && path.startsWith("#/");
  return { route: route ?? DEFAULT_ROUTE, lessonId: null, notFound };
}

export function routeFromHash(hash: string): Route {
  return parseHash(hash).route;
}

export function hrefFor(route: Route, lessonId?: string): string {
  return lessonId === undefined
    ? HASHES[route]
    : `${HASHES.lessons}/${encodeURIComponent(lessonId)}`;
}

/** Page d'une classe, ou lien d'invitation (`rejoindre/<code>`). */
export function classHref(sub: string): string {
  return `${HASHES.classes}/${sub.split("/").map(encodeURIComponent).join("/")}`;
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

/** Chemin et fragment : une chaîne, pour comparer les instantanés. */
function getLocation(): string {
  return window.location.pathname + window.location.hash;
}

/** Adresse courante, synchronisée (boutons précédent/suivant compris). */
export function useAppLocation(): AppLocation {
  const location = useSyncExternalStore(subscribe, getLocation);
  return useMemo(() => {
    const index = location.indexOf("#");
    return index === -1
      ? parseHash("", location)
      : parseHash(location.slice(index), location.slice(0, index));
  }, [location]);
}
