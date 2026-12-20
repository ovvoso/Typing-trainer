/**
 * Garde-robe de Clac : un accessoire au plus par emplacement (tête, yeux,
 * cou). Certains se gagnent en montant de niveau, d'autres viennent avec
 * frappe Pro ou l'offre Classe, les derniers se récupèrent pendant les fêtes
 * de l'année et restent ensuite. La tenue choisie est gardée sur l'appareil
 * et Clac la porte partout (toutes les mascottes se mettent à jour ensemble).
 */

import { useSyncExternalStore } from "react";
import { createCollection, createPreference } from "../../shared/storage";
import type { Text } from "../../shared/i18n";
import { currentWindow, type EventId } from "./events";

export type Slot = "head" | "eyes" | "neck";

export const SLOTS: readonly { slot: Slot; label: Text }[] = [
  { slot: "head", label: { fr: "Sur la tête", en: "On the head" } },
  { slot: "eyes", label: { fr: "Sur les yeux", en: "On the eyes" } },
  { slot: "neck", label: { fr: "Autour du cou", en: "Around the neck" } },
];

export interface OutfitItem {
  id: string;
  slot: Slot;
  name: Text;
  /**
   * Niveau à atteindre, frappe Pro, offre Classe (formateurs et élèves), ou
   * fête de l'année (à récupérer pendant la fête, gardé ensuite).
   */
  unlock: Unlock;
}

export type Unlock = { level: number } | "pro" | "class" | { event: EventId };

/** Familles d'accessoires, pour filtrer la garde-robe. */
export type Family = "level" | "pro" | "class" | "event";

export function familyOf(item: OutfitItem): Family {
  const { unlock } = item;
  if (unlock === "pro" || unlock === "class") return unlock;
  return "level" in unlock ? "level" : "event";
}

export const OUTFIT_ITEMS = [
  {
    id: "party",
    slot: "head",
    name: { fr: "Chapeau de fête", en: "Party hat" },
    unlock: { level: 2 },
  },
  {
    id: "grad",
    slot: "head",
    name: { fr: "Toque de diplômé", en: "Graduation cap" },
    unlock: { level: 6 },
  },
  {
    id: "cap",
    slot: "head",
    name: { fr: "Casquette", en: "Cap" },
    unlock: { level: 10 },
  },
  {
    id: "bandana",
    slot: "head",
    name: { fr: "Bandeau de sport", en: "Sweatband" },
    unlock: { level: 14 },
  },
  {
    id: "pilot",
    slot: "head",
    name: { fr: "Bonnet d'aviateur", en: "Aviator hat" },
    unlock: { level: 18 },
  },
  {
    id: "viking",
    slot: "head",
    name: { fr: "Casque viking", en: "Viking helmet" },
    unlock: { level: 24 },
  },
  {
    id: "wizard",
    slot: "head",
    name: { fr: "Chapeau de magicien", en: "Wizard hat" },
    unlock: { level: 30 },
  },
  {
    id: "crown",
    slot: "head",
    name: { fr: "Couronne", en: "Crown" },
    unlock: "pro",
  },
  {
    id: "beanie",
    slot: "head",
    name: { fr: "Bonnet", en: "Beanie" },
    unlock: "pro",
  },
  {
    id: "headphones",
    slot: "head",
    name: { fr: "Casque audio", en: "Headphones" },
    unlock: "pro",
  },
  {
    id: "straw",
    slot: "head",
    name: { fr: "Chapeau de paille", en: "Straw hat" },
    unlock: "pro",
  },
  {
    id: "tophat",
    slot: "head",
    name: { fr: "Haut-de-forme", en: "Top hat" },
    unlock: "pro",
  },
  {
    id: "classCap",
    slot: "head",
    name: { fr: "Casquette de la classe", en: "Class cap" },
    unlock: "class",
  },
  {
    id: "kufi",
    slot: "head",
    name: { fr: "Kufi brodé", en: "Embroidered kufi" },
    unlock: { event: "ramadan" },
  },
  {
    id: "chechia",
    slot: "head",
    name: { fr: "Chéchia de fête", en: "Festive fez" },
    unlock: { event: "korite" },
  },
  {
    id: "goldKufi",
    slot: "head",
    name: { fr: "Bonnet brodé d'or", en: "Gold-embroidered cap" },
    unlock: { event: "tabaski" },
  },
  {
    id: "turban",
    slot: "head",
    name: { fr: "Turban blanc", en: "White turban" },
    unlock: { event: "gamou" },
  },
  {
    id: "bunny",
    slot: "head",
    name: { fr: "Oreilles de lapin", en: "Bunny ears" },
    unlock: { event: "easter" },
  },
  {
    id: "santa",
    slot: "head",
    name: { fr: "Bonnet de Noël", en: "Santa hat" },
    unlock: { event: "christmas" },
  },
  {
    id: "sparkleHat",
    slot: "head",
    name: { fr: "Chapeau pailleté", en: "Sparkly hat" },
    unlock: { event: "newYear" },
  },
  {
    id: "round",
    slot: "eyes",
    name: { fr: "Lunettes rondes", en: "Round glasses" },
    unlock: { level: 3 },
  },
  {
    id: "monocle",
    slot: "eyes",
    name: { fr: "Monocle", en: "Monocle" },
    unlock: { level: 12 },
  },
  {
    id: "goggles",
    slot: "eyes",
    name: { fr: "Masque de ski", en: "Ski goggles" },
    unlock: { level: 20 },
  },
  {
    id: "hearts",
    slot: "eyes",
    name: { fr: "Lunettes cœur", en: "Heart glasses" },
    unlock: { level: 28 },
  },
  {
    id: "sun",
    slot: "eyes",
    name: { fr: "Lunettes de soleil", en: "Sunglasses" },
    unlock: "pro",
  },
  {
    id: "stars",
    slot: "eyes",
    name: { fr: "Lunettes étoiles", en: "Star glasses" },
    unlock: "pro",
  },
  {
    id: "visor",
    slot: "eyes",
    name: { fr: "Visière futuriste", en: "Future visor" },
    unlock: "pro",
  },
  {
    id: "teacher",
    slot: "eyes",
    name: { fr: "Lunettes de prof", en: "Teacher glasses" },
    unlock: "class",
  },
  {
    id: "snowflakes",
    slot: "eyes",
    name: { fr: "Lunettes flocons", en: "Snowflake glasses" },
    unlock: { event: "christmas" },
  },
  {
    id: "party2",
    slot: "eyes",
    name: { fr: "Lunettes de réveillon", en: "New Year glasses" },
    unlock: { event: "newYear" },
  },
  {
    id: "bow",
    slot: "neck",
    name: { fr: "Nœud papillon", en: "Bow tie" },
    unlock: { level: 4 },
  },
  {
    id: "medal",
    slot: "neck",
    name: { fr: "Médaille d'or", en: "Gold medal" },
    unlock: { level: 8 },
  },
  {
    id: "tie",
    slot: "neck",
    name: { fr: "Cravate", en: "Necktie" },
    unlock: { level: 11 },
  },
  {
    id: "pearls",
    slot: "neck",
    name: { fr: "Collier de perles", en: "Pearl necklace" },
    unlock: { level: 16 },
  },
  {
    id: "cape",
    slot: "neck",
    name: { fr: "Cape de héros", en: "Hero cape" },
    unlock: { level: 22 },
  },
  {
    id: "trophy",
    slot: "neck",
    name: { fr: "Médaille de champion", en: "Champion medal" },
    unlock: { level: 35 },
  },
  {
    id: "scarf",
    slot: "neck",
    name: { fr: "Écharpe", en: "Scarf" },
    unlock: "pro",
  },
  {
    id: "wax",
    slot: "neck",
    name: { fr: "Foulard en wax", en: "Wax scarf" },
    unlock: "pro",
  },
  {
    id: "chain",
    slot: "neck",
    name: { fr: "Chaîne en or", en: "Gold chain" },
    unlock: "pro",
  },
  {
    id: "whistle",
    slot: "neck",
    name: { fr: "Sifflet de la classe", en: "Class whistle" },
    unlock: "class",
  },
  {
    id: "misbaha",
    slot: "neck",
    name: { fr: "Chapelet", en: "Prayer beads" },
    unlock: { event: "ramadan" },
  },
  {
    id: "boubou",
    slot: "neck",
    name: { fr: "Col de boubou brodé", en: "Embroidered boubou collar" },
    unlock: { event: "korite" },
  },
  {
    id: "festive",
    slot: "neck",
    name: { fr: "Collier de fête", en: "Festive necklace" },
    unlock: { event: "tabaski" },
  },
  {
    id: "garland",
    slot: "neck",
    name: { fr: "Guirlande", en: "Tinsel garland" },
    unlock: { event: "christmas" },
  },
] as const satisfies readonly OutfitItem[];

export type ItemId = (typeof OUTFIT_ITEMS)[number]["id"];

/** Tenue portée : un accessoire (ou rien) par emplacement. */
export type Outfit = Readonly<Record<Slot, ItemId | null>>;

export const NO_OUTFIT: Outfit = { head: null, eyes: null, neck: null };

const ITEMS = new Map<string, OutfitItem>(
  OUTFIT_ITEMS.map((item) => [item.id, item]),
);

export function itemById(id: string): OutfitItem | undefined {
  return ITEMS.get(id);
}

/** Ce qui ouvre les accessoires de l'utilisateur. */
export interface Access {
  level: number;
  pro: boolean;
  /** Offre Classe : formateur abonné ou élève d'une classe. */
  classes: boolean;
  /** Accessoires de fête déjà récupérés. */
  collected: ReadonlySet<string>;
}

/** L'accessoire est-il à l'utilisateur (il peut le porter) ? */
export function isItemUnlocked(item: OutfitItem, access: Access): boolean {
  const { unlock } = item;
  if (unlock === "pro") return access.pro;
  if (unlock === "class") return access.classes;
  if ("level" in unlock) return access.level >= unlock.level;
  return access.collected.has(item.id);
}

/** Fête pendant laquelle l'accessoire se récupère aujourd'hui, ou `null`. */
export function collectableEvent(item: OutfitItem, now: Date): EventId | null {
  const { unlock } = item;
  if (typeof unlock === "string" || !("event" in unlock)) return null;
  return currentWindow(unlock.event, now) ? unlock.event : null;
}

/**
 * La tenue sans les accessoires d'un abonnement terminé (Pro ou Classe).
 * Les accessoires de niveau et de fête restent.
 */
export function withoutLapsed(
  outfit: Outfit,
  access: { pro: boolean; classes: boolean },
): Outfit {
  const keep = (id: ItemId | null) => {
    const unlock = id === null ? undefined : itemById(id)?.unlock;
    if (unlock === "pro" && !access.pro) return null;
    if (unlock === "class" && !access.classes) return null;
    return id;
  };
  return {
    head: keep(outfit.head),
    eyes: keep(outfit.eyes),
    neck: keep(outfit.neck),
  };
}

const prefs = Object.fromEntries(
  (["head", "eyes", "neck"] as const).map((slot) => [
    slot,
    createPreference(
      `clac-${slot}`,
      "none",
      (value): value is string =>
        value === "none" || itemById(value)?.slot === slot,
    ),
  ]),
) as Record<Slot, ReturnType<typeof createPreference<string>>>;

function read(): Outfit {
  const get = (slot: Slot) => {
    const id = prefs[slot].load();
    return id === "none" ? null : (id as ItemId);
  };
  return { head: get("head"), eyes: get("eyes"), neck: get("neck") };
}

let current: Outfit | null = null;
const listeners = new Set<() => void>();

export const outfitStore = {
  get: (): Outfit => {
    current ??= read();
    return current;
  },
  set: (next: Outfit): void => {
    for (const { slot } of SLOTS) prefs[slot].save(next[slot] ?? "none");
    current = next;
    for (const listener of listeners) listener();
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Tenue actuelle de Clac (re-rendu quand elle change). */
export function useOutfit(): Outfit {
  return useSyncExternalStore(
    outfitStore.subscribe,
    outfitStore.get,
    outfitStore.get,
  );
}

// ---------------------------------------------------------------------------
// Accessoires de fête récupérés
// ---------------------------------------------------------------------------

const collectedStore = createCollection<readonly string[]>({
  name: "clac-collected",
  version: 1,
  defaultValue: () => [],
  parse: (data) =>
    Array.isArray(data)
      ? data.filter(
          (id): id is string => typeof id === "string" && ITEMS.has(id),
        )
      : null,
});

let collected: ReadonlySet<string> | null = null;
const collectedListeners = new Set<() => void>();

function getCollected(): ReadonlySet<string> {
  collected ??= new Set(collectedStore.load());
  return collected;
}

function subscribeCollected(listener: () => void): () => void {
  collectedListeners.add(listener);
  return () => {
    collectedListeners.delete(listener);
  };
}

/** Garde pour toujours un accessoire de fête récupéré pendant sa fête. */
export function collectItem(id: ItemId): void {
  const set = getCollected();
  if (set.has(id)) return;
  const next = new Set(set).add(id);
  collectedStore.save([...next]);
  collected = next;
  for (const listener of collectedListeners) listener();
}

/** Accessoires de fête récupérés (re-rendu quand la liste change). */
export function useCollected(): ReadonlySet<string> {
  return useSyncExternalStore(subscribeCollected, getCollected, getCollected);
}

/** Pour les tests : relit le stockage. */
export function resetCollectedCache(): void {
  collected = null;
}
