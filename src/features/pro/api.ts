import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecord } from "../../shared/storage";
import type { Certificate } from "../certificate/certificate";
import type { Currency } from "./pricing";
import {
  AlreadyProError,
  fail,
  PaymentClosedError,
  ProRequiredError,
  ProUnavailableError,
  TooManyAttemptsError,
  type ServerError,
} from "./errors";
import { type OfferId, parseRedeemResult, type RedeemResult } from "./pro";
import type { Text } from "../../shared/i18n";

export {
  AlreadyProError,
  PaymentClosedError,
  ProRequiredError,
  ProUnavailableError,
  TooManyAttemptsError,
} from "./errors";
export { fetchProStatus } from "./status";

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
export function explainProError(error: unknown): Text {
  if (error instanceof TooManyAttemptsError) {
    return {
      fr: "Trop d'essais. Réessaie dans une heure.",
      en: "Too many attempts. Try again in an hour.",
    };
  }
  if (error instanceof ProUnavailableError) {
    return {
      fr: "Cette fonction n'est pas encore activée sur le serveur.",
      en: "This feature is not enabled on the server yet.",
    };
  }
  if (error instanceof ProRequiredError) {
    return {
      fr: "Ton abonnement Pro n'est plus actif.",
      en: "Your Pro subscription is no longer active.",
    };
  }
  if (error instanceof AlreadyProError) {
    return {
      fr: "Tu es déjà Pro : tu pourras renouveler 7 jours avant la fin.",
      en: "You are already Pro: you can renew 7 days before the end.",
    };
  }
  if (error instanceof PaymentClosedError) {
    return {
      fr: "Le paiement n'est pas encore ouvert.",
      en: "Payment is not open yet.",
    };
  }
  return {
    fr: "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.",
    en: "Could not reach the server. Check your connection and try again.",
  };
}
