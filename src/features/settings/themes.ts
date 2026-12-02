export interface ThemeColors {
  /** Fond de la page. */
  bg: string;
  /** Fond des cartes et panneaux. */
  surface: string;
  /** Bordures et séparateurs. */
  border: string;
  /** Texte principal. */
  text: string;
  /** Éléments discrets (désactivés, décor). Pas pour du texte à lire. */
  muted: string;
  /** Texte secondaire (contraste AA garanti). */
  subtle: string;
  /** Couleur d'accent, pour les fonds (boutons, jauges). */
  accent: string;
  /** Accent utilisable comme couleur de texte (contraste AA). */
  accentInk: string;
  /** Texte posé sur un fond `accent`. */
  onAccent: string;
  error: string;
  errorExtra: string;
}

export interface Theme {
  id: string;
  name: string;
  scheme: "dark" | "light";
  colors: ThemeColors;
}

export const themes: Theme[] = [
  {
    id: "frappe",
    name: "nuit",
    scheme: "dark",
    colors: {
      bg: "#131c22",
      surface: "#1b262d",
      border: "#2f3f49",
      text: "#eef4f7",
      muted: "#4a5c67",
      subtle: "#9aabb5",
      accent: "#ffc21a",
      accentInk: "#ffc21a",
      onAccent: "#2b1d00",
      error: "#ff6b6b",
      errorExtra: "#5c2a2e",
    },
  },
  {
    id: "frappe-light",
    name: "jour",
    scheme: "light",
    colors: {
      bg: "#ffffff",
      surface: "#f5f7f8",
      border: "#e1e6e9",
      text: "#26313a",
      muted: "#c3ccd1",
      subtle: "#5b6770",
      accent: "#ffb700",
      accentInk: "#875800",
      onAccent: "#2b1d00",
      error: "#c62828",
      errorExtra: "#fde2e2",
    },
  },
  {
    id: "serika",
    name: "serika dark",
    scheme: "dark",
    colors: {
      bg: "#0f1114",
      surface: "#1a1d21",
      border: "#2c3036",
      text: "#d1d0c5",
      muted: "#3a3d42",
      subtle: "#8b8d90",
      accent: "#e2b714",
      accentInk: "#e2b714",
      onAccent: "#0f1114",
      error: "#e2626e",
      errorExtra: "#7e2a33",
    },
  },
  {
    id: "dracula",
    name: "dracula",
    scheme: "dark",
    colors: {
      bg: "#282a36",
      surface: "#343746",
      border: "#4a4d61",
      text: "#f8f8f2",
      muted: "#44475a",
      subtle: "#a3aed6",
      accent: "#bd93f9",
      accentInk: "#bd93f9",
      onAccent: "#1e1f29",
      error: "#ff8a8a",
      errorExtra: "#833",
    },
  },
  {
    id: "nord",
    name: "nord",
    scheme: "dark",
    colors: {
      bg: "#2e3440",
      surface: "#3b4252",
      border: "#4c566a",
      text: "#eceff4",
      muted: "#434c5e",
      subtle: "#a7b1c4",
      accent: "#88c0d0",
      accentInk: "#88c0d0",
      onAccent: "#242933",
      error: "#f2a5ab",
      errorExtra: "#5c3a3f",
    },
  },
  {
    id: "gruvbox",
    name: "gruvbox",
    scheme: "dark",
    colors: {
      bg: "#1d2021",
      surface: "#32302f",
      border: "#504945",
      text: "#ebdbb2",
      muted: "#3c3836",
      subtle: "#a89984",
      accent: "#fabd2f",
      accentInk: "#fabd2f",
      onAccent: "#1d2021",
      error: "#ff7a68",
      errorExtra: "#722529",
    },
  },
  {
    id: "rose-pine",
    name: "rosé pine",
    scheme: "dark",
    colors: {
      bg: "#191724",
      surface: "#26233a",
      border: "#403d52",
      text: "#e0def4",
      muted: "#403d52",
      subtle: "#908caa",
      accent: "#ebbcba",
      accentInk: "#ebbcba",
      onAccent: "#191724",
      error: "#eb6f92",
      errorExtra: "#5a2b3b",
    },
  },
  {
    id: "matrix",
    name: "matrix",
    scheme: "dark",
    colors: {
      bg: "#0a0f0a",
      surface: "#121a12",
      border: "#1f2e1f",
      text: "#8ff0a4",
      muted: "#1e2a1e",
      subtle: "#5fa86f",
      accent: "#15ff5c",
      accentInk: "#15ff5c",
      onAccent: "#0a0f0a",
      error: "#ff5f5f",
      errorExtra: "#5a2020",
    },
  },
  {
    id: "solarized-light",
    name: "solarized light",
    scheme: "light",
    colors: {
      bg: "#fdf6e3",
      surface: "#eee8d5",
      border: "#ddd6c1",
      text: "#073642",
      muted: "#d6cfb7",
      subtle: "#4f646b",
      accent: "#b58900",
      accentInk: "#7a5d00",
      onAccent: "#002b36",
      error: "#c0302c",
      errorExtra: "#f2c4c2",
    },
  },
];

/** Thème clair par défaut : des couleurs vives et ouvertes pour apprendre. */
export const DEFAULT_THEME_ID = "frappe-light";

/** Retourne le thème demandé, ou le thème par défaut s'il est inconnu. */
export function findTheme(id: string): Theme {
  const theme =
    themes.find((t) => t.id === id) ??
    themes.find((t) => t.id === DEFAULT_THEME_ID);
  if (!theme)
    throw new Error(`Thème par défaut introuvable : ${DEFAULT_THEME_ID}`);
  return theme;
}

/** Luminance relative (WCAG 2.2). */
function luminance(hex: string): number {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.replace(/./g, "$&$&") : value;
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => {
    const channel = parseInt(full.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste entre deux couleurs (1 à 21). */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

/** Bleu des liens et petits textes « info », lisible sur le fond du thème. */
export function infoInk(scheme: Theme["scheme"]): string {
  return scheme === "light" ? "#0b6a9c" : "#5cc8ff";
}

/** Violet de l'XP, assez contrasté pour du texte sur le fond du thème. */
export function xpInk(scheme: Theme["scheme"]): string {
  return scheme === "light" ? "#8b3fd1" : "#dcaaff";
}
