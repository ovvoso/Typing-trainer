import type { SupabaseClient } from "@supabase/supabase-js";
import { isRecord } from "../../shared/storage";
import { fail } from "./errors";
import { parseTime, type ProStatus } from "./pro";

/** Abonnement et certificats débloqués du compte connecté. */
export async function fetchProStatus(
  client: SupabaseClient,
  userId: string,
): Promise<ProStatus> {
  const readAccess = (columns: string) =>
    client
      .from("pro_access")
      .select(columns)
      .eq("user_id", userId)
      .maybeSingle();
  const [first, certificates] = await Promise.all([
    readAccess("pro_until, plan"),
    client.from("certificates").select("code").eq("user_id", userId),
  ]);
  // 42703 : colonne `plan` absente (script 20261212000000 pas encore lancé).
  const access =
    first.error?.code === "42703" ? await readAccess("pro_until") : first;
  if (access.error) fail(access.error);
  if (certificates.error) fail(certificates.error);
  const row: unknown = access.data;
  const rows: unknown = certificates.data;
  return {
    proUntil: isRecord(row) ? parseTime(row.pro_until) : null,
    plan:
      isRecord(row) && (row.plan === "monthly" || row.plan === "yearly")
        ? row.plan
        : null,
    certificates: new Set(
      (Array.isArray(rows) ? rows : []).flatMap((r: unknown) =>
        isRecord(r) && typeof r.code === "string" ? [r.code] : [],
      ),
    ),
  };
}
