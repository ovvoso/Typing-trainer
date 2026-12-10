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
// Offres (prix par pays : voir pricing.ts)
// ---------------------------------------------------------------------------

export type OfferId = "monthly" | "yearly" | "certificate";

export interface Offer {
  id: OfferId;
  name: string;
  period: string;
}

export const OFFER_IDS: readonly OfferId[] = [
  "monthly",
  "yearly",
  "certificate",
];

export const OFFERS: Readonly<Record<OfferId, Offer>> = {
  monthly: { id: "monthly", name: "Pro mensuel", period: "par mois" },
  yearly: { id: "yearly", name: "Pro annuel", period: "par an" },
  certificate: {
    id: "certificate",
    name: "Un certificat",
    period: "à l'unité",
  },
};
