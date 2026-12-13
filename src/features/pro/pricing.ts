import { createPreference } from "../../shared/storage";
import type { OfferId } from "./pro";
import { INTL_LOCALES, type Locale } from "../../shared/i18n";

/**
 * Prix par pays : chaque pays paie dans sa devise. Ces prix servent à
 * l'affichage ; au paiement, le serveur applique les siens (table
 * `payment_prices`, mêmes valeurs).
 */
export type Currency = "XOF" | "XAF" | "GNF" | "EUR";

export interface Country {
  /** Code ISO 3166-1 alpha-2 ; `ZZ` : autre pays. */
  code: string;
  name: string;
  currency: Currency;
}

export const COUNTRIES: readonly Country[] = [
  { code: "SN", name: "Sénégal", currency: "XOF" },
  { code: "BJ", name: "Bénin", currency: "XOF" },
  { code: "BF", name: "Burkina Faso", currency: "XOF" },
  { code: "CI", name: "Côte d'Ivoire", currency: "XOF" },
  { code: "GW", name: "Guinée-Bissau", currency: "XOF" },
  { code: "ML", name: "Mali", currency: "XOF" },
  { code: "NE", name: "Niger", currency: "XOF" },
  { code: "TG", name: "Togo", currency: "XOF" },
  { code: "GN", name: "Guinée", currency: "GNF" },
  { code: "CM", name: "Cameroun", currency: "XAF" },
  { code: "CF", name: "Centrafrique", currency: "XAF" },
  { code: "CG", name: "Congo", currency: "XAF" },
  { code: "GA", name: "Gabon", currency: "XAF" },
  { code: "GQ", name: "Guinée équatoriale", currency: "XAF" },
  { code: "TD", name: "Tchad", currency: "XAF" },
  { code: "BE", name: "Belgique", currency: "EUR" },
  { code: "FR", name: "France", currency: "EUR" },
  { code: "ZZ", name: "Autre pays (euro)", currency: "EUR" },
];

const DEFAULT_COUNTRY = "SN";

/** Montants en plus petite unité (FCFA, franc guinéen, centime d'euro). */
export const PRICES: Readonly<Record<Currency, Record<OfferId, number>>> = {
  XOF: {
    monthly: 2000,
    yearly: 15000,
    certificate: 1500,
    class_monthly: 10000,
    class_yearly: 90000,
  },
  XAF: {
    monthly: 2000,
    yearly: 15000,
    certificate: 1500,
    class_monthly: 10000,
    class_yearly: 90000,
  },
  GNF: {
    monthly: 30000,
    yearly: 225000,
    certificate: 22000,
    class_monthly: 150000,
    class_yearly: 1350000,
  },
  EUR: {
    monthly: 300,
    yearly: 2300,
    certificate: 230,
    class_monthly: 1500,
    class_yearly: 13500,
  },
};

export function countryOf(code: string): Country {
  return (
    COUNTRIES.find((c) => c.code === code) ??
    COUNTRIES.find((c) => c.code === DEFAULT_COUNTRY) ?? {
      code: DEFAULT_COUNTRY,
      name: "Sénégal",
      currency: "XOF",
    }
  );
}

/** Fuseau horaire du système → pays (sans géolocalisation ni réseau). */
const TIME_ZONES: Readonly<Record<string, string>> = {
  "Africa/Dakar": "SN",
  "Africa/Porto-Novo": "BJ",
  "Africa/Ouagadougou": "BF",
  "Africa/Abidjan": "CI",
  "Africa/Bissau": "GW",
  "Africa/Bamako": "ML",
  "Africa/Niamey": "NE",
  "Africa/Lome": "TG",
  "Africa/Conakry": "GN",
  "Africa/Douala": "CM",
  "Africa/Bangui": "CF",
  "Africa/Brazzaville": "CG",
  "Africa/Libreville": "GA",
  "Africa/Malabo": "GQ",
  "Africa/Ndjamena": "TD",
  "Europe/Brussels": "BE",
  "Europe/Paris": "FR",
};

/**
 * Pays probable : région de la langue (`fr-SN`), sinon fuseau horaire,
 * sinon le Sénégal. L'utilisateur peut toujours en choisir un autre.
 */
export function guessCountry(
  languages: readonly string[],
  timeZone: string,
): string {
  for (const language of languages) {
    const region = language.split("-")[1]?.toUpperCase();
    if (region && COUNTRIES.some((c) => c.code === region)) return region;
  }
  return TIME_ZONES[timeZone] ?? DEFAULT_COUNTRY;
}

export const countryPreference = createPreference(
  "pay-country",
  "",
  (value): value is string => COUNTRIES.some((c) => c.code === value),
);

/** Pays choisi, ou deviné au premier passage. */
export function loadCountry(): string {
  const saved = countryPreference.load();
  if (saved !== "") return saved;
  return guessCountry(
    navigator.languages,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
}

/** Nom du pays dans la langue de l'interface (noms du navigateur). */
export function countryName(country: Country, locale: Locale = "fr"): string {
  if (country.code === "ZZ") {
    return locale === "fr" ? country.name : "Other country (euro)";
  }
  if (locale === "fr") return country.name;
  try {
    return (
      new Intl.DisplayNames(INTL_LOCALES[locale], { type: "region" }).of(
        country.code,
      ) ?? country.name
    );
  } catch {
    return country.name;
  }
}

/** Montant lisible : « 2 000 FCFA », « 30 000 GNF », « 3,00 € ». */
export function formatPrice(
  amount: number,
  currency: Currency,
  locale: Locale = "fr",
): string {
  const tag = INTL_LOCALES[locale];
  switch (currency) {
    case "XOF":
    case "XAF":
    case "GNF": {
      const whole = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
      return `${whole.format(amount)} ${currency === "GNF" ? "GNF" : "FCFA"}`;
    }
    case "EUR":
      return new Intl.NumberFormat(tag, {
        style: "currency",
        currency: "EUR",
      }).format(amount / 100);
  }
}

/** Économie de l'offre annuelle par rapport à douze mois (en %). */
export function yearlySaving(
  currency: Currency,
  plan: "pro" | "class" = "pro",
): number {
  const prices = PRICES[currency];
  const [monthly, yearly] =
    plan === "class"
      ? [prices.class_monthly, prices.class_yearly]
      : [prices.monthly, prices.yearly];
  return Math.round((1 - yearly / (monthly * 12)) * 100);
}
