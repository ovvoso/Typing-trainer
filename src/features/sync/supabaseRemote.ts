import type { SupabaseClient } from "@supabase/supabase-js";
import { isFiniteNumber, isRecord } from "../../shared/storage";
import { USER_DATA_KEYS, type UserDataKey } from "./userData";
import type { Remote, RemoteRow } from "./engine";

/** Table créée par `supabase/migrations/…_user_data.sql`. */
const TABLE = "user_data";
/**
 * Colonnes ajoutées après la création de la table (migrations suivantes).
 * Tant que le projet Supabase ne les a pas, la synchro continue sans elles.
 */
const LATER_COLUMNS: readonly UserDataKey[] = ["rewards", "words", "coach"];
/** Code PostgreSQL « clé déjà existante ». */
const UNIQUE_VIOLATION = "23505";
/** Colonne inconnue (PostgreSQL à la lecture, PostgREST à l'écriture). */
const UNKNOWN_COLUMN = new Set(["42703", "PGRST204"]);

function toRow(
  value: unknown,
  columns: readonly UserDataKey[],
): RemoteRow | null {
  if (!isRecord(value) || !isFiniteNumber(value.revision)) return null;
  const row: RemoteRow = { revision: value.revision };
  for (const column of columns) row[column] = value[column];
  return row;
}

/**
 * Ligne de l'utilisateur dans Supabase. La sécurité au niveau des lignes
 * (RLS) garantit côté serveur qu'un compte ne lit et n'écrit que la sienne.
 */
export function supabaseRemote(client: SupabaseClient, userId: string): Remote {
  let columns: readonly UserDataKey[] = USER_DATA_KEYS;

  /**
   * La table n'a pas encore les dernières colonnes : on se passe de la plus
   * récente encore demandée, puis de la suivante si besoin.
   */
  const dropLaterColumns = (code: string | undefined): boolean => {
    if (code === undefined || !UNKNOWN_COLUMN.has(code)) return false;
    const newest = [...LATER_COLUMNS]
      .reverse()
      .find((key) => columns.includes(key));
    if (newest === undefined) return false;
    columns = columns.filter((key) => key !== newest);
    return true;
  };

  /** Ne garde que les colonnes connues du serveur. */
  const known = (row: RemoteRow): RemoteRow => {
    const out: RemoteRow = { revision: row.revision };
    for (const column of columns) out[column] = row[column];
    return out;
  };

  const remote: Remote = {
    async fetch() {
      const { data, error } = await client
        .from(TABLE)
        .select(["revision", ...columns].join(", "))
        .eq("user_id", userId)
        .maybeSingle();
      if (error) {
        if (dropLaterColumns(error.code)) return remote.fetch();
        throw new Error(error.message);
      }
      const row: unknown = data;
      if (row === null) return null;
      const parsed = toRow(row, columns);
      if (!parsed) throw new Error("Synchronisation : ligne invalide");
      return parsed;
    },

    async insert(row) {
      const { error } = await client
        .from(TABLE)
        .insert({ user_id: userId, ...known(row) });
      if (error?.code === UNIQUE_VIOLATION) return false;
      if (error) {
        if (dropLaterColumns(error.code)) return remote.insert(row);
        throw new Error(error.message);
      }
      return true;
    },

    async update(row, expectedRevision) {
      const { data, error } = await client
        .from(TABLE)
        .update(known(row))
        .eq("user_id", userId)
        .eq("revision", expectedRevision)
        .select("revision");
      if (error) {
        if (dropLaterColumns(error.code))
          return remote.update(row, expectedRevision);
        throw new Error(error.message);
      }
      const rows: unknown = data;
      return Array.isArray(rows) && rows.length > 0;
    },
  };
  return remote;
}
