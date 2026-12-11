import { createPreference } from "../../shared/storage";

/** Couleurs de peau des mains dessinées (au choix de l'utilisateur). */
export const SKINS = {
  ebony: {
    label: "Ébène",
    base: "#8a5636",
    light: "#a86f4b",
    dark: "#683c22",
    line: "#43240f",
  },
  brown: {
    label: "Brun",
    base: "#c0845a",
    light: "#d9a073",
    dark: "#9a6038",
    line: "#6b3d1c",
  },
  light: {
    label: "Clair",
    base: "#f0c8a5",
    light: "#f9dcc3",
    dark: "#d8a47f",
    line: "#a26c47",
  },
} as const;

export type SkinId = keyof typeof SKINS;

export const SKIN_IDS = Object.keys(SKINS) as SkinId[];

export const skinPreference = createPreference(
  "hands-skin",
  "brown",
  (value): value is SkinId => value in SKINS,
);
