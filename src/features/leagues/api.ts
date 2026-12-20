import type { SupabaseClient } from "@supabase/supabase-js";
import { isFiniteNumber, isRecord } from "../../shared/storage";
import type { LeagueMember } from "./leagues";

/** Ligne de `league_members` telle que la renvoie le serveur. */
function parseMember(row: unknown): LeagueMember | null {
  if (
    !isRecord(row) ||
    typeof row.user_id !== "string" ||
    typeof row.group_id !== "string" ||
    typeof row.week !== "string" ||
    typeof row.name !== "string" ||
    !isFiniteNumber(row.division) ||
    !isFiniteNumber(row.xp)
  ) {
    return null;
  }
  const optional = (value: unknown) => (isFiniteNumber(value) ? value : null);
  return {
    userId: row.user_id,
    groupId: row.group_id,
    week: row.week,
    division: row.division,
    xp: row.xp,
    name: row.name,
    avatarUrl: typeof row.avatar_url === "string" ? row.avatar_url : null,
    previousDivision: optional(row.previous_division),
    previousRank: optional(row.previous_rank),
    previousSize: optional(row.previous_size),
  };
}

/** Le serveur n'a pas (encore) les ligues : script SQL non lancé. */
export class LeaguesUnavailableError extends Error {
  constructor() {
    super("Ligues non activées sur le serveur");
    this.name = "LeaguesUnavailableError";
  }
}

interface ServerError {
  code?: string;
  message: string;
}

function fail(error: ServerError): never {
  // PGRST202 : fonction inconnue ; 42P01 : table inconnue.
  if (error.code === "PGRST202" || error.code === "42P01") {
    throw new LeaguesUnavailableError();
  }
  throw new Error(error.message);
}

const COLUMNS =
  "user_id, group_id, week, division, xp, name, avatar_url, previous_division, previous_rank, previous_size";

/**
 * Inscrit le joueur à la ligue de la semaine (si besoin) et envoie son XP de
 * la semaine (le serveur garde la plus haute).
 */
export async function syncLeague(
  client: SupabaseClient,
  profile: { name: string; avatarUrl: string | null },
  xp: number,
): Promise<LeagueMember> {
  const result: { data: unknown; error: ServerError | null } = await client.rpc(
    "league_sync",
    {
      p_name: profile.name,
      p_avatar_url: profile.avatarUrl,
      p_xp: Math.round(xp),
    },
  );
  if (result.error) fail(result.error);
  const member = parseMember(result.data);
  if (!member) throw new Error("Réponse inattendue du serveur");
  return member;
}

/** Les membres d'un groupe. */
export async function fetchGroup(
  client: SupabaseClient,
  groupId: string,
): Promise<LeagueMember[]> {
  const { data, error } = await client
    .from("league_members")
    .select(COLUMNS)
    .eq("group_id", groupId)
    .limit(30);
  if (error) fail(error);
  return (data as unknown[]).flatMap((row) => {
    const member = parseMember(row);
    return member ? [member] : [];
  });
}

/** Résultat final d'une semaine passée (voir `league_results()`). */
export interface WeekResult {
  week: string;
  division: number;
  rank: number;
  size: number;
  xp: number;
}

function parseResult(row: unknown): WeekResult | null {
  if (
    !isRecord(row) ||
    typeof row.week !== "string" ||
    !isFiniteNumber(row.division) ||
    !isFiniteNumber(row.rank) ||
    !isFiniteNumber(row.size) ||
    !isFiniteNumber(row.xp)
  ) {
    return null;
  }
  return {
    week: row.week,
    division: row.division,
    rank: row.rank,
    size: row.size,
    xp: row.xp,
  };
}

/** Résultats des semaines passées du joueur, de la plus récente à la plus ancienne. */
export async function fetchResults(
  client: SupabaseClient,
): Promise<WeekResult[]> {
  const result: { data: unknown; error: ServerError | null } =
    await client.rpc("league_results");
  if (result.error) fail(result.error);
  return Array.isArray(result.data)
    ? result.data.flatMap((row) => {
        const parsed = parseResult(row);
        return parsed ? [parsed] : [];
      })
    : [];
}
