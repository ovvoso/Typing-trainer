import type { SupabaseClient } from "@supabase/supabase-js";
import { isFiniteNumber, isRecord } from "../../shared/storage";
import type { Remote, RemoteRow } from "./engine";

/** Table créée par `supabase/migrations/…_user_data.sql`. */
const TABLE = "user_data";
const COLUMNS = "revision, history, lessons, daily, heatmap";
/** Code PostgreSQL « clé déjà existante ». */
const UNIQUE_VIOLATION = "23505";

function toRow(value: unknown): RemoteRow | null {
  if (!isRecord(value) || !isFiniteNumber(value.revision)) return null;
  return {
    revision: value.revision,
    history: value.history,
    lessons: value.lessons,
    daily: value.daily,
    heatmap: value.heatmap,
  };
}

/**
 * Ligne de l'utilisateur dans Supabase. La sécurité au niveau des lignes
 * (RLS) garantit côté serveur qu'un compte ne lit et n'écrit que la sienne.
 */
export function supabaseRemote(client: SupabaseClient, userId: string): Remote {
  return {
    async fetch() {
      const { data, error } = await client
        .from(TABLE)
        .select(COLUMNS)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      const row: unknown = data;
      if (row === null) return null;
      const parsed = toRow(row);
      if (!parsed) throw new Error("Synchronisation : ligne invalide");
      return parsed;
    },

    async insert(row) {
      const { error } = await client
        .from(TABLE)
        .insert({ user_id: userId, ...row });
      if (error?.code === UNIQUE_VIOLATION) return false;
      if (error) throw new Error(error.message);
      return true;
    },

    async update(row, expectedRevision) {
      const { data, error } = await client
        .from(TABLE)
        .update(row)
        .eq("user_id", userId)
        .eq("revision", expectedRevision)
        .select("revision");
      if (error) throw new Error(error.message);
      const rows: unknown = data;
      return Array.isArray(rows) && rows.length > 0;
    },
  };
}
