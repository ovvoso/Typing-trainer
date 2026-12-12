/**
 * Garde-robe de Clac : un accessoire au plus par emplacement (tête, yeux,
 * cou). Certains se gagnent en montant de niveau, les autres viennent avec
 * frappe Pro. La tenue choisie est gardée sur l'appareil et Clac la porte
 * partout (toutes les mascottes se mettent à jour ensemble).
 */

import { useSyncExternalStore } from "react";
import { createPreference } from "../../shared/storage";
import type { Text } from "../../shared/i18n";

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
  /** Niveau à atteindre, ou frappe Pro. */
  unlock: { level: number } | "pro";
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
    id: "round",
    slot: "eyes",
    name: { fr: "Lunettes rondes", en: "Round glasses" },
    unlock: { level: 3 },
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

/** L'accessoire est-il disponible (niveau atteint, ou abonné Pro) ? */
export function isItemUnlocked(
  item: OutfitItem,
  level: number,
  pro: boolean,
): boolean {
  return item.unlock === "pro" ? pro : level >= item.unlock.level;
}

/** La tenue sans les accessoires Pro (abonnement terminé). */
export function withoutPro(outfit: Outfit): Outfit {
  const keep = (id: ItemId | null) =>
    id !== null && itemById(id)?.unlock !== "pro" ? id : null;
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
