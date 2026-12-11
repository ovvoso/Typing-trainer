/**
 * Droits frappe Pro tels que le serveur les donne. Module minimal : il est
 * chargé avec la page principale (couronne sur la photo).
 */
export interface ProStatus {
  /** Fin de l'abonnement Pro (ms), ou `null` sans abonnement. */
  proUntil: number | null;
  /** Offre payée en cours ; `null` : Pro offert (code promo) ou aucun. */
  plan: "monthly" | "yearly" | null;
  /** Codes des certificats débloqués (téléchargeables). */
  certificates: ReadonlySet<string>;
}

export const NO_PRO: ProStatus = {
  proUntil: null,
  plan: null,
  certificates: new Set(),
};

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

/** Le serveur n'a pas (encore) frappe Pro : script SQL non lancé. */
export class ProUnavailableError extends Error {
  constructor() {
    super("frappe Pro non activé sur le serveur");
    this.name = "ProUnavailableError";
  }
}
