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
  /** D'où vient Pro : abonnement, offre Classe, ou classe d'un formateur. */
  proSource: ProSource | null;
  /** Fin de l'offre Classe (ms), même passée ; `null` sans offre Classe. */
  classUntil: number | null;
  /** Offre Classe payée ; `null` : offerte (code promo) ou aucune. */
  classPlan: "class_monthly" | "class_yearly" | null;
  /** A créé au moins une classe (même si l'offre est finie). */
  classOwner: boolean;
  /** Élève d'au moins une classe. */
  classMember: boolean;
}

export type ProSource = "pro" | "class" | "teacher";

export const NO_PRO: ProStatus = {
  proUntil: null,
  plan: null,
  certificates: new Set(),
  proSource: null,
  classUntil: null,
  classPlan: null,
  classOwner: false,
  classMember: false,
};

export function isProActive(status: ProStatus, now: number): boolean {
  return status.proUntil !== null && status.proUntil > now;
}

/** L'offre Classe est active : créer des classes, inviter, donner des devoirs. */
export function isClassPlanActive(status: ProStatus, now: number): boolean {
  return status.classUntil !== null && status.classUntil > now;
}

/** Le menu « Classes » a un sens pour ce compte. */
export function hasClassesAccess(status: ProStatus, now: number): boolean {
  return (
    isClassPlanActive(status, now) || status.classOwner || status.classMember
  );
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
