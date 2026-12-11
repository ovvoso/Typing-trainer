import { rawStorage } from "../../shared/storage";
import {
  USER_DATA_KEYS,
  userData,
  userDataParts,
  type UserData,
  type UserDataKey,
} from "./userData";

/**
 * Ligne du serveur : une enveloppe versionnée par partie des données. Une
 * partie absente de la ligne n'existe pas encore sur le serveur (colonne pas
 * encore créée) : elle reste sur l'appareil.
 */
export type RemoteRow = { revision: number } & Partial<
  Record<UserDataKey, unknown>
>;

/** Accès au serveur (Supabase en production, simulé dans les tests). */
export interface Remote {
  fetch: () => Promise<RemoteRow | null>;
  /** `false` : la ligne existe déjà (créée entre-temps par un autre appareil). */
  insert: (row: RemoteRow) => Promise<boolean>;
  /** `false` : la ligne a changé depuis la lecture (autre appareil). */
  update: (row: RemoteRow, expectedRevision: number) => Promise<boolean>;
}

export type SyncResult = "synced" | "outdated";

/** Compte dont les données sont sur cet appareil (dernière synchro réussie). */
const OWNER_KEY = "sync.owner";
/** Tentatives quand un autre appareil écrit en même temps. */
const MAX_ATTEMPTS = 3;

interface DecodedRow {
  data: Partial<UserData>;
  /** Une partie vient d'une version plus récente de l'app. */
  newer: boolean;
}

function decodePart<K extends UserDataKey>(
  key: K,
  envelope: unknown,
): UserData[K] | "newer" | undefined {
  // Partie absente (jamais envoyée) : rien à fusionner.
  if (envelope === null || envelope === undefined) return undefined;
  const decoded = userDataParts[key].store.decode(envelope);
  if (decoded.status === "newer") return "newer";
  return decoded.status === "ok" ? decoded.value : undefined;
}

function decodeRow(row: RemoteRow | null): DecodedRow {
  if (!row) return { data: {}, newer: false };
  const parts = {
    history: decodePart("history", row.history),
    lessons: decodePart("lessons", row.lessons),
    daily: decodePart("daily", row.daily),
    heatmap: decodePart("heatmap", row.heatmap),
    rewards: decodePart("rewards", row.rewards),
    words: decodePart("words", row.words),
    coach: decodePart("coach", row.coach),
  };
  const newer = Object.values(parts).includes("newer");
  const data: Partial<UserData> = {};
  if (parts.history !== undefined && parts.history !== "newer")
    data.history = parts.history;
  if (parts.lessons !== undefined && parts.lessons !== "newer")
    data.lessons = parts.lessons;
  if (parts.daily !== undefined && parts.daily !== "newer")
    data.daily = parts.daily;
  if (parts.heatmap !== undefined && parts.heatmap !== "newer")
    data.heatmap = parts.heatmap;
  if (parts.rewards !== undefined && parts.rewards !== "newer")
    data.rewards = parts.rewards;
  if (parts.words !== undefined && parts.words !== "newer")
    data.words = parts.words;
  if (parts.coach !== undefined && parts.coach !== "newer")
    data.coach = parts.coach;
  return { data, newer };
}

function encodeAll(data: UserData): Record<UserDataKey, unknown> {
  return {
    history: userDataParts.history.store.encode(data.history),
    lessons: userDataParts.lessons.store.encode(data.lessons),
    daily: userDataParts.daily.store.encode(data.daily),
    heatmap: userDataParts.heatmap.store.encode(data.heatmap),
    rewards: userDataParts.rewards.store.encode(data.rewards),
    words: userDataParts.words.store.encode(data.words),
    coach: userDataParts.coach.store.encode(data.coach),
  };
}

/**
 * Égalité de valeurs JSON, sans tenir compte de l'ordre des clés (le
 * serveur ne le conserve pas).
 */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, i) => sameJson(item, b[i]))
    );
  }
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const keys = Object.keys(x);
  return (
    keys.length === Object.keys(y).length &&
    keys.every((key) => key in y && sameJson(x[key], y[key]))
  );
}

/**
 * Une synchronisation : lit les données du compte, les fusionne avec celles
 * de cet appareil, puis envoie le résultat s'il apporte du nouveau.
 *
 * - Les fusions sont commutatives et idempotentes : l'ordre des appareils et
 *   les synchronisations répétées ne changent pas le résultat.
 * - L'écriture n'a lieu que si la ligne n'a pas changé depuis la lecture
 *   (numéro de révision) ; sinon on recommence avec la nouvelle version, et
 *   aucune partie jouée ailleurs n'est perdue.
 */
export async function syncOnce(
  remote: Remote,
  userId: string,
): Promise<SyncResult> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const row = await remote.fetch();
    const { data, newer } = decodeRow(row);
    // Données d'une version plus récente de l'app : on ne les écrase pas.
    if (newer) return "outdated";

    const owner = rawStorage.getItem(OWNER_KEY);
    if (owner !== null && owner !== userId) {
      // Les données de cet appareil sont celles d'un autre compte (déjà
      // envoyées sur ce compte) : on ne les mélange pas.
      userData.replace(data);
    } else {
      userData.merge(data);
    }

    const local = encodeAll(userData.get());
    const upToDate =
      row !== null &&
      USER_DATA_KEYS.every(
        (key) => !(key in row) || sameJson(local[key], row[key]),
      );
    const written =
      upToDate ||
      (row
        ? await remote.update(
            { ...local, revision: row.revision + 1 },
            row.revision,
          )
        : await remote.insert({ ...local, revision: 1 }));
    if (written) {
      rawStorage.setItem(OWNER_KEY, userId);
      return "synced";
    }
  }
  throw new Error("Synchronisation : trop d'écritures simultanées");
}
