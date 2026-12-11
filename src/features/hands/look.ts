import { createPreference } from "../../shared/storage";
import type { HandType } from "./geometry";

/** Couleurs de peau des mains dessinées (au choix de l'utilisateur). */
export const SKINS = {
  ebony: {
    label: { fr: "Ébène", en: "Ebony" },
    base: "#8d5a3b",
    light: "#a2704f",
    dark: "#734529",
    line: "#3f2313",
  },
  brown: {
    label: { fr: "Brun", en: "Brown" },
    base: "#c98f63",
    light: "#dba77d",
    dark: "#ad744a",
    line: "#5e3519",
  },
  light: {
    label: { fr: "Clair", en: "Light" },
    base: "#f6d2b4",
    light: "#fde3cd",
    dark: "#e4b38f",
    line: "#8a5a3a",
  },
} as const;

export type SkinId = keyof typeof SKINS;

export const SKIN_IDS = Object.keys(SKINS) as SkinId[];

/** Manche et poignet de chaque type de mains. */
export const HAND_TYPES = {
  homme: {
    label: { fr: "Un homme", en: "A man" },
    sleeve: "#2f5597",
    sleeveDark: "#23427a",
    cuff: "#f4f6fa",
    cuffLine: "#c9d1de",
    bracelet: null,
  },
  femme: {
    label: { fr: "Une femme", en: "A woman" },
    sleeve: "#c2477e",
    sleeveDark: "#9f3565",
    cuff: "#f3a7c4",
    cuffLine: "#d77aa0",
    bracelet: "#e8b93a",
  },
} as const satisfies Record<HandType, unknown>;

export const HAND_TYPE_IDS = Object.keys(HAND_TYPES) as HandType[];

/** Apparence des mains dessinées sur le clavier. */
export interface HandsLook {
  skin: SkinId;
  type: HandType;
}

export const skinPreference = createPreference(
  "hands-skin",
  "brown",
  (value): value is SkinId => value in SKINS,
);

export const handTypePreference = createPreference(
  "hands-type",
  "homme",
  (value): value is HandType => value in HAND_TYPES,
);

export function loadLook(): HandsLook {
  return { skin: skinPreference.load(), type: handTypePreference.load() };
}

export function saveLook(look: HandsLook): void {
  skinPreference.save(look.skin);
  handTypePreference.save(look.type);
}
