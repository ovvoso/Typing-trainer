import { useSyncExternalStore } from "react";

/** Onglets de l'application, dans l'ordre d'affichage. */
export const ROUTES = ["practice", "lessons", "stats", "settings"] as const;
export type Route = (typeof ROUTES)[number];

/** Adresse de chaque onglet (`#/lecons`, …) : un rechargement garde l'onglet. */
const HASHES: Readonly<Record<Route, string>> = {
  practice: "#/entrainement",
  lessons: "#/lecons",
  stats: "#/statistiques",
  settings: "#/reglages",
};

export const DEFAULT_ROUTE: Route = "practice";

export function routeFromHash(hash: string): Route {
  return ROUTES.find((route) => HASHES[route] === hash) ?? DEFAULT_ROUTE;
}

export function hrefFor(route: Route): string {
  return HASHES[route];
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

/** Onglet courant, synchronisé avec l'adresse (boutons précédent/suivant compris). */
export function useRoute(): Route {
  return routeFromHash(useSyncExternalStore(subscribe, getHash));
}
