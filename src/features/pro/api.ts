import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecord } from "../../shared/storage";
import type { Certificate } from "../certificate/certificate";
import {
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
  return "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.";
}
