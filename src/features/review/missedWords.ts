import { deviceId } from "../../shared/id";
import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";

/**
 * Mots ratés : chaque mot où une erreur a été faite (même corrigée), pour
 * la révision ciblée de frappe Pro. Comme la carte des erreurs, chaque
 * appareil tient ses propres compteurs, et la fusion garde la version la
 * plus récente de chacun. Un mot réussi en révision est « maîtrisé » : il
 * sort de la liste jusqu'à la prochaine erreur.
 */

export interface WordStat {
  /** Nombre de parties où le mot a été raté. */
  misses: number;
  /** Dernière erreur (ms). */
  last: number;
}

export interface DeviceWords {
  since: number;
  updatedAt: number;
  words: Record<string, WordStat>;
}

export interface MissedWordsState {
  devices: Record<string, DeviceWords>;
  /** Mot → date où il a été réussi en révision. */
  mastered: Record<string, number>;
  clearedAt: number;
}

/** Mots gardés par appareil (les plus récemment ratés). */
export const MAX_WORDS = 150;
/** Mots maîtrisés gardés en mémoire. */
const MAX_MASTERED = 300;

function isWordStat(value: unknown): value is WordStat {
  return (
    isRecord(value) &&
    isFiniteNumber(value.misses) &&
    isFiniteNumber(value.last)
  );
}

function parseWords(data: unknown): Record<string, WordStat> | null {
  if (!isRecord(data)) return null;
  const out: Record<string, WordStat> = {};
  for (const [word, stat] of Object.entries(data)) {
    if (isWordStat(stat)) out[word] = stat;
  }
  return out;
}

export const missedWordsStore = createCollection<MissedWordsState>({
  name: "missed-words",
  version: 1,
  defaultValue: () => ({ devices: {}, mastered: {}, clearedAt: 0 }),
  parse: (data) => {
    if (!isRecord(data) || !isRecord(data.devices)) return null;
    const devices: Record<string, DeviceWords> = {};
    for (const [id, entry] of Object.entries(data.devices)) {
      if (
        !isRecord(entry) ||
        !isFiniteNumber(entry.since) ||
        !isFiniteNumber(entry.updatedAt)
      ) {
        continue;
      }
      const words = parseWords(entry.words);
      if (words) {
        devices[id] = { since: entry.since, updatedAt: entry.updatedAt, words };
      }
    }
    const mastered: Record<string, number> = {};
    if (isRecord(data.mastered)) {
      for (const [word, at] of Object.entries(data.mastered)) {
        if (isFiniteNumber(at)) mastered[word] = at;
      }
    }
    return {
      devices,
      mastered,
      clearedAt: isFiniteNumber(data.clearedAt) ? data.clearedAt : 0,
    };
  },
});

/** Garde les `max` entrées les plus récentes. */
function keepRecent<T>(
  entries: Record<string, T>,
  max: number,
  time: (value: T) => number,
): Record<string, T> {
  const list = Object.entries(entries);
  if (list.length <= max) return entries;
  list.sort((a, b) => time(b[1]) - time(a[1]) || a[0].localeCompare(b[0]));
  return Object.fromEntries(list.slice(0, max));
}

/** Ajoute les mots ratés d'une partie (compteurs de cet appareil). */
export function recordMissedWords(
  state: Readonly<MissedWordsState>,
  words: readonly string[],
  now: number,
): MissedWordsState {
  if (words.length === 0) return state;
  const id = deviceId();
  const own = state.devices[id] ?? { since: now, updatedAt: now, words: {} };
  const next = { ...own.words };
  for (const word of words) {
    next[word] = { misses: (next[word]?.misses ?? 0) + 1, last: now };
  }
  const result: MissedWordsState = {
    ...state,
    devices: {
      ...state.devices,
      [id]: {
        since: own.since,
        updatedAt: now,
        words: keepRecent(next, MAX_WORDS, (s) => s.last),
      },
    },
  };
  missedWordsStore.save(result);
  return result;
}

/** Mots réussis en révision : ils sortent de la liste. */
export function markMastered(
  state: Readonly<MissedWordsState>,
  words: readonly string[],
  now: number,
): MissedWordsState {
  if (words.length === 0) return state;
  const mastered = { ...state.mastered };
  for (const word of words) mastered[word] = now;
  const result: MissedWordsState = {
    ...state,
    mastered: keepRecent(mastered, MAX_MASTERED, (at) => at),
  };
  missedWordsStore.save(result);
  return result;
}

export interface MissedWord {
  word: string;
  misses: number;
  last: number;
}

/**
 * Mots à réviser : ratés depuis leur dernière réussite en révision, les plus
 * souvent ratés d'abord, puis les plus récents.
 */
export function wordsToReview(
  state: Readonly<MissedWordsState>,
  limit = 20,
): MissedWord[] {
  const totals = new Map<string, MissedWord>();
  for (const device of Object.values(state.devices)) {
    if (state.clearedAt > 0 && device.since < state.clearedAt) continue;
    for (const [word, stat] of Object.entries(device.words)) {
      const cur = totals.get(word);
      totals.set(word, {
        word,
        misses: (cur?.misses ?? 0) + stat.misses,
        last: Math.max(cur?.last ?? 0, stat.last),
      });
    }
  }
  return [...totals.values()]
    .filter((w) => w.last > (state.mastered[w.word] ?? 0))
    .sort(
      (a, b) =>
        b.misses - a.misses || b.last - a.last || a.word.localeCompare(b.word),
    )
    .slice(0, limit);
}

/**
 * Fusion de deux appareils : la version la plus récente des compteurs de
 * chacun, et la réussite la plus récente de chaque mot. Commutative et
 * idempotente.
 */
export function mergeMissedWords(
  a: Readonly<MissedWordsState>,
  b: Readonly<MissedWordsState>,
): MissedWordsState {
  const clearedAt = Math.max(a.clearedAt, b.clearedAt);
  const devices: Record<string, DeviceWords> = {};
  for (const source of [a.devices, b.devices]) {
    for (const [id, entry] of Object.entries(source)) {
      if (clearedAt > 0 && entry.since < clearedAt) continue;
      const cur = devices[id];
      const size = (d: DeviceWords) => Object.keys(d.words).length;
      const newer =
        !cur ||
        entry.updatedAt > cur.updatedAt ||
        (entry.updatedAt === cur.updatedAt && size(entry) > size(cur));
      if (newer) devices[id] = entry;
    }
  }
  const mastered: Record<string, number> = { ...a.mastered };
  for (const [word, at] of Object.entries(b.mastered)) {
    mastered[word] = Math.max(mastered[word] ?? 0, at);
  }
  return {
    devices,
    mastered: keepRecent(mastered, MAX_MASTERED, (at) => at),
    clearedAt,
  };
}
