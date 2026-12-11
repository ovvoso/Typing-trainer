/**
 * Langue de l'interface (français ou anglais). Chaque texte est écrit à
 * côté de sa traduction, `t({ fr: "Leçons", en: "Lessons" })` : pas de
 * fichier de traductions à télécharger, et chaque page n'embarque que ses
 * propres textes. Le choix est gardé sur l'appareil ; à la première visite,
 * la langue du navigateur décide.
 */

import { useCallback, useSyncExternalStore } from "react";
import { createPreference } from "./storage";

export type Locale = "fr" | "en";

export const LOCALES: Readonly<Record<Locale, string>> = {
  fr: "Français",
  en: "English",
};

/** Code de langue pour `Intl` (dates, nombres). */
export const INTL_LOCALES: Readonly<Record<Locale, string>> = {
  fr: "fr-FR",
  en: "en-US",
};

/** Un texte dans chaque langue. */
export type Text = Readonly<Record<Locale, string>>;

const isLocale = (value: string): value is Locale => value in LOCALES;

/** Langue du navigateur : anglais s'il le demande en premier, sinon français. */
export function browserLocale(
  languages: readonly string[] = typeof navigator === "undefined"
    ? []
    : navigator.languages,
): Locale {
  for (const lang of languages) {
    const base = lang.slice(0, 2).toLowerCase();
    if (isLocale(base)) return base;
  }
  return "fr";
}

/**
 * Tant que toutes les pages ne sont pas traduites, le français reste la
 * langue par défaut ; l'anglais se choisit dans Réglages ou à l'accueil.
 * Une fois la traduction complète : `browserLocale()` à la place de "fr".
 */
const DEFAULT_LOCALE: Locale = "fr";

const preference = createPreference("locale", DEFAULT_LOCALE, isLocale);

let current: Locale | null = null;
const listeners = new Set<() => void>();

function apply(locale: Locale) {
  if (typeof document !== "undefined") document.documentElement.lang = locale;
}

export const localeStore = {
  get: (): Locale => {
    if (current === null) {
      current = preference.load();
      apply(current);
    }
    return current;
  },
  set: (locale: Locale): void => {
    preference.save(locale);
    current = locale;
    apply(locale);
    for (const listener of listeners) listener();
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useLocale(): Locale {
  return useSyncExternalStore(
    localeStore.subscribe,
    localeStore.get,
    localeStore.get,
  );
}

/** Traduit un texte dans la langue choisie (re-rendu au changement). */
export function useT(): (text: Text) => string {
  const locale = useLocale();
  return useCallback((text: Text) => text[locale], [locale]);
}
