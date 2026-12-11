/** Erreurs du serveur pour frappe Pro (codes PostgREST et PostgreSQL). */

/** Le serveur n'a pas (encore) frappe Pro : script SQL non lancé. */
export class ProUnavailableError extends Error {
  constructor() {
    super("frappe Pro non activé sur le serveur");
    this.name = "ProUnavailableError";
  }
}

/** Trop de codes promo faux en une heure. */
export class TooManyAttemptsError extends Error {
  constructor() {
    super("Trop d'essais");
    this.name = "TooManyAttemptsError";
  }
}

/** Débloquer avec Pro sans abonnement actif. */
export class ProRequiredError extends Error {
  constructor() {
    super("Pro requis");
    this.name = "ProRequiredError";
  }
}

/** Déjà Pro : pas de second achat de la même offre. */
export class AlreadyProError extends Error {
  constructor() {
    super("Déjà Pro");
    this.name = "AlreadyProError";
  }
}

/** Paiement fermé (mode « off ») ou réservé aux testeurs. */
export class PaymentClosedError extends Error {
  constructor() {
    super("Paiement indisponible");
    this.name = "PaymentClosedError";
  }
}

export interface ServerError {
  code?: string;
  message: string;
}

/** Codes d'erreur de PostgREST et PostgreSQL : fonction ou table inconnue. */
const UNAVAILABLE = new Set(["PGRST202", "PGRST205", "42P01", "42883"]);

export function fail(error: ServerError): never {
  if (error.code !== undefined && UNAVAILABLE.has(error.code)) {
    throw new ProUnavailableError();
  }
  if (error.code === "P0002") throw new TooManyAttemptsError();
  if (error.code === "P0003") throw new ProRequiredError();
  if (error.code === "P0004") throw new PaymentClosedError();
  if (error.code === "P0005") throw new AlreadyProError();
  throw new Error(error.message);
}
