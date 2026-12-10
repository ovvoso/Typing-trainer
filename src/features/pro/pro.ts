import { isRecord } from "../../shared/storage";

/**
 * frappe Pro : ce que le compte a débloqué, tel que le serveur le dit.
 * L'app ne s'accorde jamais rien elle-même : elle lit ses droits et demande
 * au serveur de les changer (code promo, paiement confirmé).
 */
export interface ProStatus {
  /** Fin de l'abonnement Pro (ms), ou `null` sans abonnement. */
  proUntil: number | null;
  /** Codes des certificats débloqués (téléchargeables). */
  certificates: ReadonlySet<string>;
}

export const NO_PRO: ProStatus = { proUntil: null, certificates: new Set() };

export function isProActive(status: ProStatus, now: number): boolean {
  return status.proUntil !== null && status.proUntil > now;
}

/** Le certificat peut être téléchargé, partagé et imprimé. */
export function isCertificateUnlocked(
  status: ProStatus,
  code: string,
): boolean {
  return status.certificates.has(code);
}

/** Lit une date renvoyée par le serveur (ISO 8601), sinon `null`. */
export function parseTime(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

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
// Offres (prix de référence en francs CFA ; d'autres devises viendront avec
// le paiement).
// ---------------------------------------------------------------------------

export type OfferId = "monthly" | "yearly" | "certificate";

export interface Offer {
  id: OfferId;
  name: string;
  /** Prix en francs CFA (XOF). */
  price: number;
  period: string;
}

export const OFFERS: readonly Offer[] = [
  { id: "monthly", name: "Pro mensuel", price: 2000, period: "par mois" },
  { id: "yearly", name: "Pro annuel", price: 15000, period: "par an" },
  {
    id: "certificate",
    name: "Un certificat",
    price: 1500,
    period: "à l'unité",
  },
];

const FCFA = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

export function formatFcfa(amount: number): string {
  return `${FCFA.format(amount)} FCFA`;
}

/** Économie de l'offre annuelle par rapport à douze mois (en %). */
export function yearlySaving(monthly: number, yearly: number): number {
  return Math.round((1 - yearly / (monthly * 12)) * 100);
}
