import type { Route } from "./routes";

/** Icônes des onglets (traits simples, couleur héritée du texte). */
const PATHS: Readonly<Record<Route, string>> = {
  // Clavier
  practice:
    "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 9h.01M11 9h.01M15 9h.01M7 13h.01M17 13h.01M9 15.5h6",
  // Chemin d'étapes
  lessons:
    "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7",
  // Graphique
  stats: "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3M20 16V6",
  // Curseurs
  settings:
    "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4",
};

export function RouteIcon({ route }: { route: Route }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[route]} />
    </svg>
  );
}
