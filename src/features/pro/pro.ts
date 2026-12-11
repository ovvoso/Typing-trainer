import { isRecord } from "../../shared/storage";

/**
 * frappe Pro : ce que le compte a débloqué, tel que le serveur le dit.
 * L'app ne s'accorde jamais rien elle-même : elle lit ses droits et demande
 * au serveur de les changer (code promo, paiement confirmé).
 */
import { isProActive, parseTime, type ProStatus } from "./access";
import type { Text } from "../../shared/i18n";

export {
  isCertificateUnlocked,
  isProActive,
  NO_PRO,
  parseTime,
  type ProStatus,
} from "./access";

/** Résultat d'un code promo (voir `redeem_promo` côté serveur). */
export type RedeemResult =
  | { status: "invalid" }
  | { status: "already_used" }
  /** Code « certificat » utilisé sans certificat à débloquer. */
  | { status: "needs_certificate" }
  | { status: "ok"; grants: "pro"; proUntil: number }
  | { status: "ok"; grants: "certificate"; certificate: string };

export function parseRedeemResult(data: unknown): RedeemResult | null {
  if (!isRecord(data)) return null;
  switch (data.status) {
    case "invalid":
    case "already_used":
    case "needs_certificate":
      return { status: data.status };
    case "ok": {
      if (data.grants === "pro") {
        const proUntil = parseTime(data.pro_until);
        return proUntil === null
          ? null
          : { status: "ok", grants: "pro", proUntil };
      }
      if (
        data.grants === "certificate" &&
        typeof data.certificate === "string"
      ) {
        return {
          status: "ok",
          grants: "certificate",
          certificate: data.certificate,
        };
      }
      return null;
    }
    default:
      return null;
  }
}

/** Codes promo : lettres, chiffres et tirets (comme côté serveur). */
export function normalizePromoCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function isPromoCode(value: string): boolean {
  return /^[A-Z0-9-]{4,32}$/.test(value);
}

// ---------------------------------------------------------------------------
// Offres (prix par pays : voir pricing.ts)
// ---------------------------------------------------------------------------

export type OfferId = "monthly" | "yearly" | "certificate";

export interface Offer {
  id: OfferId;
  name: Text;
  period: Text;
}

export const OFFER_IDS: readonly OfferId[] = [
  "monthly",
  "yearly",
  "certificate",
];

export const OFFERS: Readonly<Record<OfferId, Offer>> = {
  monthly: {
    id: "monthly",
    name: { fr: "Pro mensuel", en: "Monthly Pro" },
    period: { fr: "par mois", en: "per month" },
  },
  yearly: {
    id: "yearly",
    name: { fr: "Pro annuel", en: "Yearly Pro" },
    period: { fr: "par an", en: "per year" },
  },
  certificate: {
    id: "certificate",
    name: { fr: "Un certificat", en: "One certificate" },
    period: { fr: "à l'unité", en: "one-off" },
  },
};

/** On peut racheter Pro quand il reste au plus ce temps (comme le serveur). */
export const RENEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Ce que l'on peut faire d'une offre d'abonnement : l'acheter (ou la
 * renouveler, ou passer à l'annuel), ou rien car elle est en cours ou
 * incluse dans l'offre en cours. Règle identique à `create_payment`.
 */
export type OfferAction = "buy" | "renew" | "upgrade" | "current" | "included";

export function offerAction(
  status: ProStatus,
  offer: "monthly" | "yearly",
  now: number,
): OfferAction {
  if (!isProActive(status, now)) return "buy";
  const renewable = (status.proUntil ?? 0) - now <= RENEW_WINDOW_MS;
  if (offer === "yearly") {
    if (status.plan !== "yearly") return "upgrade";
    return renewable ? "renew" : "current";
  }
  if (renewable) return "renew";
  return status.plan === "monthly" ? "current" : "included";
}

/** Nom de l'offre en cours, pour « Pro annuel actif jusqu'au… ». */
export function planName(plan: ProStatus["plan"]): Text {
  if (plan === "monthly") return OFFERS.monthly.name;
  if (plan === "yearly") return OFFERS.yearly.name;
  return { fr: "frappe Pro", en: "frappe Pro" };
}
