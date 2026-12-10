import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecord } from "../../shared/storage";
import type { Certificate } from "../certificate/certificate";
import type { Currency } from "./pricing";
import {
  type OfferId,
  parseRedeemResult,
  parseTime,
  type ProStatus,
  type RedeemResult,
} from "./pro";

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

/** Paiement fermé (mode « off ») ou réservé aux testeurs. */
export class PaymentClosedError extends Error {
  constructor() {
    super("Paiement indisponible");
    this.name = "PaymentClosedError";
  }
}

interface ServerError {
  code?: string;
  message: string;
}

/** Codes d'erreur de PostgREST et PostgreSQL : fonction ou table inconnue. */
const UNAVAILABLE = new Set(["PGRST202", "PGRST205", "42P01", "42883"]);

function fail(error: ServerError): never {
  if (error.code !== undefined && UNAVAILABLE.has(error.code)) {
    throw new ProUnavailableError();
  }
  if (error.code === "P0002") throw new TooManyAttemptsError();
  if (error.code === "P0003") throw new ProRequiredError();
  if (error.code === "P0004") throw new PaymentClosedError();
  throw new Error(error.message);
}

/** Ce que le serveur enregistre d'un certificat. */
function certificatePayload(certificate: Certificate) {
  return {
    code: certificate.code,
    name: certificate.name,
    wpm: certificate.wpm,
    accuracy: certificate.accuracy,
    date: certificate.date,
    layout: certificate.layout ?? "azerty",
  };
}

/** Abonnement et certificats débloqués du compte connecté. */
export async function fetchProStatus(
  client: SupabaseClient,
  userId: string,
): Promise<ProStatus> {
  const [access, certificates] = await Promise.all([
    client
      .from("pro_access")
      .select("pro_until")
      .eq("user_id", userId)
      .maybeSingle(),
    client.from("certificates").select("code").eq("user_id", userId),
  ]);
  if (access.error) fail(access.error);
  if (certificates.error) fail(certificates.error);
  const row: unknown = access.data;
  const rows: unknown = certificates.data;
  return {
    proUntil: isRecord(row) ? parseTime(row.pro_until) : null,
    certificates: new Set(
      (Array.isArray(rows) ? rows : []).flatMap((r: unknown) =>
        isRecord(r) && typeof r.code === "string" ? [r.code] : [],
      ),
    ),
  };
}

/**
 * Utilise un code promo. `certificate` : le certificat à débloquer, pour un
 * code qui en débloque un.
 */
export async function redeemPromo(
  client: SupabaseClient,
  code: string,
  certificate: Certificate | null,
): Promise<RedeemResult> {
  const result: { data: unknown; error: ServerError | null } = await client.rpc(
    "redeem_promo",
    {
      p_code: code,
      p_certificate: certificate ? certificatePayload(certificate) : null,
    },
  );
  if (result.error) fail(result.error);
  const parsed = parseRedeemResult(result.data);
  if (!parsed) throw new Error("Réponse inattendue du serveur");
  return parsed;
}

/** Débloque un certificat grâce à l'abonnement Pro. */
export async function unlockCertificate(
  client: SupabaseClient,
  certificate: Certificate,
): Promise<string> {
  const result: { data: unknown; error: ServerError | null } = await client.rpc(
    "unlock_certificate",
    { p_certificate: certificatePayload(certificate) },
  );
  if (result.error) fail(result.error);
  if (typeof result.data !== "string") {
    throw new Error("Réponse inattendue du serveur");
  }
  return result.data;
}

// ---------------------------------------------------------------------------
// Paiement
// ---------------------------------------------------------------------------

export type PaymentMode = "off" | "test" | "live";

export interface PaymentConfig {
  mode: PaymentMode;
  /** Le compte peut simuler des paiements (mode test). */
  tester: boolean;
}

/** Le compte peut payer : paiement réel ouvert, ou testeur en mode test. */
export function canPay(config: PaymentConfig): boolean {
  return config.mode === "live" || (config.mode === "test" && config.tester);
}

export async function fetchPaymentConfig(
  client: SupabaseClient,
): Promise<PaymentConfig> {
  const result: { data: unknown; error: ServerError | null } =
    await client.rpc("payment_config");
  if (result.error) fail(result.error);
  const data = result.data;
  if (
    !isRecord(data) ||
    (data.mode !== "off" && data.mode !== "test" && data.mode !== "live")
  ) {
    throw new Error("Réponse inattendue du serveur");
  }
  return { mode: data.mode, tester: data.tester === true };
}

export interface Payment {
  id: string;
  amount: number;
  currency: Currency;
  /** `test` : paiement simulé. */
  test: boolean;
}

export type CreatePaymentResult =
  | { status: "created"; payment: Payment }
  /** Certificat déjà débloqué par ce compte : rien à payer. */
  | { status: "already_unlocked" };

const CURRENCIES = new Set<string>(["XOF", "XAF", "GNF", "EUR"]);

/** Demande de paiement ; le serveur fixe le montant. */
export async function createPayment(
  client: SupabaseClient,
  offer: OfferId,
  currency: Currency,
  country: string,
  certificate: Certificate | null,
): Promise<CreatePaymentResult> {
  const result: { data: unknown; error: ServerError | null } = await client.rpc(
    "create_payment",
    {
      p_offer: offer,
      p_currency: currency,
      p_country: country,
      p_certificate: certificate ? certificatePayload(certificate) : null,
    },
  );
  if (result.error) fail(result.error);
  const data = result.data;
  if (isRecord(data) && data.status === "already_unlocked") {
    return { status: "already_unlocked" };
  }
  if (
    !isRecord(data) ||
    data.status !== "created" ||
    typeof data.id !== "string" ||
    typeof data.amount !== "number" ||
    typeof data.currency !== "string" ||
    !CURRENCIES.has(data.currency)
  ) {
    throw new Error("Réponse inattendue du serveur");
  }
  return {
    status: "created",
    payment: {
      id: data.id,
      amount: data.amount,
      currency: data.currency as Currency,
      test: data.provider === "test",
    },
  };
}

/** Mode test : simule l'issue du paiement. Renvoie son nouvel état. */
export async function simulatePayment(
  client: SupabaseClient,
  id: string,
  success: boolean,
): Promise<"paid" | "failed"> {
  const result: { data: unknown; error: ServerError | null } = await client.rpc(
    "simulate_payment",
    { p_id: id, p_success: success },
  );
  if (result.error) fail(result.error);
  if (result.data === "paid" || result.data === "failed") return result.data;
  throw new Error("Réponse inattendue du serveur");
}

/** Message à montrer pour une erreur de ces fonctions. */
export function explainProError(error: unknown): string {
  if (error instanceof TooManyAttemptsError) {
    return "Trop d'essais. Réessaie dans une heure.";
  }
  if (error instanceof ProUnavailableError) {
    return "Cette fonction n'est pas encore activée sur le serveur.";
  }
  if (error instanceof ProRequiredError) {
    return "Ton abonnement Pro n'est plus actif.";
  }
  if (error instanceof PaymentClosedError) {
    return "Le paiement n'est pas encore ouvert.";
  }
  return "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.";
}
