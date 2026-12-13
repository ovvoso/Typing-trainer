import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecord } from "../../shared/storage";
import {
  parseTime,
  ProUnavailableError,
  type ProSource,
  type ProStatus,
} from "./access";

/** Table ou fonction inconnue : script SQL de frappe Pro pas encore lancé. */
const UNAVAILABLE = new Set(["PGRST202", "PGRST205", "42P01"]);

function fail(error: { code?: string; message: string }): never {
  if (error.code !== undefined && UNAVAILABLE.has(error.code)) {
    throw new ProUnavailableError();
  }
  throw new Error(error.message);
}

type Access = Omit<ProStatus, "certificates">;

const SOURCES: readonly ProSource[] = ["pro", "class", "teacher"];

/** Lit la réponse de `access_status` (voir 20261218000000_class_plan.sql). */
export function parseAccessStatus(data: unknown): Access {
  const row = isRecord(data) ? data : {};
  return {
    proUntil: parseTime(row.pro_until),
    plan: row.plan === "monthly" || row.plan === "yearly" ? row.plan : null,
    proSource: SOURCES.find((s) => s === row.pro_source) ?? null,
    classUntil: parseTime(row.class_until),
    classPlan:
      row.class_plan === "class_monthly" || row.class_plan === "class_yearly"
        ? row.class_plan
        : null,
    classOwner: row.class_owner === true,
    classMember: row.class_member === true,
  };
}

/** Ancien serveur (sans offre Classe) : lecture directe de `pro_access`. */
async function readLegacyAccess(
  client: SupabaseClient,
  userId: string,
): Promise<Access> {
  const read = (columns: string) =>
    client
      .from("pro_access")
      .select(columns)
      .eq("user_id", userId)
      .maybeSingle();
  const first = await read("pro_until, plan");
  // 42703 : colonne `plan` absente (script 20261212000000 pas encore lancé).
  const access =
    first.error?.code === "42703" ? await read("pro_until") : first;
  if (access.error) fail(access.error);
  const parsed = parseAccessStatus(access.data);
  return {
    ...parsed,
    proSource:
      parsed.proUntil !== null && parsed.proUntil > Date.now() ? "pro" : null,
  };
}

async function readAccess(
  client: SupabaseClient,
  userId: string,
): Promise<Access> {
  const result: {
    data: unknown;
    error: { code?: string; message: string } | null;
  } = await client.rpc("access_status");
  // Fonction absente (script de l'offre Classe pas encore lancé) ou en
  // erreur (script lancé à moitié) : l'abonnement Pro se lit quand même.
  if (result.error) return readLegacyAccess(client, userId);
  return parseAccessStatus(result.data);
}

/** Abonnements (Pro, Classe) et certificats débloqués du compte connecté. */
export async function fetchProStatus(
  client: SupabaseClient,
  userId: string,
): Promise<ProStatus> {
  const [access, certificates] = await Promise.all([
    readAccess(client, userId),
    client.from("certificates").select("code").eq("user_id", userId),
  ]);
  if (certificates.error) fail(certificates.error);
  const rows: unknown = certificates.data;
  return {
    ...access,
    certificates: new Set(
      (Array.isArray(rows) ? rows : []).flatMap((r: unknown) =>
        isRecord(r) && typeof r.code === "string" ? [r.code] : [],
      ),
    ),
  };
}
