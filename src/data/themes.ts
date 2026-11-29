export interface ThemeColors {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  subtle: string;
  accent: string;
  error: string;
  errorExtra: string;
}

export interface Theme {
  id: string;
  name: string;
  colors: ThemeColors;
}

export const themes: Theme[] = [
  {
    id: "serika",
    name: "serika dark",
    colors: {
      bg: "#0f1114",
      surface: "#1a1d21",
      text: "#d1d0c5",
      muted: "#3a3d42",
      subtle: "#646669",
      accent: "#e2b714",
      error: "#ca4754",
      errorExtra: "#7e2a33",
    },
  },
  {
    id: "dracula",
    name: "dracula",
    colors: {
      bg: "#282a36",
      surface: "#343746",
      text: "#f8f8f2",
      muted: "#44475a",
      subtle: "#6272a4",
      accent: "#bd93f9",
      error: "#ff5555",
      errorExtra: "#833",
    },
  },
  {
    id: "nord",
    name: "nord",
    colors: {
      bg: "#2e3440",
      surface: "#3b4252",
      text: "#d8dee9",
      muted: "#434c5e",
      subtle: "#616e88",
      accent: "#88c0d0",
      error: "#bf616a",
      errorExtra: "#5c3a3f",
    },
  },
  {
    id: "gruvbox",
    name: "gruvbox",
    colors: {
      bg: "#1d2021",
      surface: "#32302f",
      text: "#ebdbb2",
      muted: "#3c3836",
      subtle: "#928374",
      accent: "#fabd2f",
      error: "#fb4934",
      errorExtra: "#722529",
    },
  },
  {
    id: "rose-pine",
    name: "rosé pine",
    colors: {
      bg: "#191724",
      surface: "#26233a",
      text: "#e0def4",
      muted: "#403d52",
      subtle: "#6e6a86",
      accent: "#ebbcba",
      error: "#eb6f92",
      errorExtra: "#5a2b3b",
    },
  },
  {
    id: "matrix",
    name: "matrix",
    colors: {
      bg: "#0a0f0a",
      surface: "#121a12",
      text: "#8ff0a4",
      muted: "#1e2a1e",
      subtle: "#3d6b3d",
      accent: "#15ff5c",
      error: "#ff5f5f",
      errorExtra: "#5a2020",
    },
  },
  {
    id: "solarized-light",
    name: "solarized light",
    colors: {
      bg: "#fdf6e3",
      surface: "#eee8d5",
      text: "#586e75",
      muted: "#d6cfb7",
      subtle: "#93a1a1",
      accent: "#b58900",
      error: "#dc322f",
      errorExtra: "#f2c4c2",
    },
  },
];

export const DEFAULT_THEME_ID = "serika";

/** Retourne le thème demandé, ou le thème par défaut s'il est inconnu. */
export function findTheme(id: string): Theme {
  const theme =
    themes.find((t) => t.id === id) ??
    themes.find((t) => t.id === DEFAULT_THEME_ID);
  if (!theme)
    throw new Error(`Thème par défaut introuvable : ${DEFAULT_THEME_ID}`);
  return theme;
}
