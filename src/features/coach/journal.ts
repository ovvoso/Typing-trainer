/**
 * Journal du coach : habitudes de frappe cumulées (confusions, temps par
 * touche, familles de caractères) et résumé des dernières parties. Comme la
 * carte des erreurs, chaque appareil ne fait qu'augmenter ses propres
 * compteurs ; la fusion garde la version la plus récente de chacun.
 */

import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { deviceId } from "../../shared/id";
import {
  CHAR_CLASSES,
  type CharClass,
  type ClassStat,
  type Habits,
  type Timing,
} from "../typing/habits";

export type SessionKind = "lesson" | "practice";

/** Résumé d'une partie, pour suivre les tendances. */
export interface Session {
  at: number;
  kind: SessionKind;
  wpm: number;
  /** Précision, en pour cent. */
  acc: number;
  /** Durée de frappe, en millisecondes. */
  ms: number;
  /** Caractères tapés. */
  chars: number;
  /** Frappes fausses. */
  errors: number;
  backspaces: number;
  pauses: number;
  /** Vitesse de la première et de la seconde moitié (endurance). */
  first: number;
  last: number;
  /** Régularité du rythme, de 0 à 100. */
  steady: number;
}

export interface CoachDevice {
  since: number;
  updatedAt: number;
  confusions: Record<string, number>;
  timing: Record<string, Timing>;
  classes: Partial<Record<CharClass, ClassStat>>;
  /** Dernières parties, de la plus ancienne à la plus récente. */
  sessions: Session[];
}

export interface CoachState {
  devices: Record<string, CoachDevice>;
  clearedAt: number;
}

/** Paires de confusion gardées par appareil (les plus fréquentes). */
const MAX_CONFUSIONS = 120;
/** Parties gardées par appareil. */
const MAX_SESSIONS = 40;
/** Parties gardées après fusion des appareils. */
export const MAX_ALL_SESSIONS = 60;

const SESSION_FIELDS = [
  "at",
  "wpm",
  "acc",
  "ms",
  "chars",
  "errors",
  "backspaces",
  "pauses",
  "first",
  "last",
  "steady",
] as const;

function isSession(value: unknown): value is Session {
  return (
    isRecord(value) &&
    (value.kind === "lesson" || value.kind === "practice") &&
    SESSION_FIELDS.every((field) => isFiniteNumber(value[field]))
  );
}

function isTiming(value: unknown): value is Timing {
  return isRecord(value) && isFiniteNumber(value.n) && isFiniteNumber(value.ms);
}

function isClassStat(value: unknown): value is ClassStat {
  return (
    isRecord(value) &&
    isTiming(value) &&
    isFiniteNumber(value.attempts) &&
    isFiniteNumber(value.errors)
  );
}

function parseDevice(value: unknown): CoachDevice | null {
  if (
    !isRecord(value) ||
    !isFiniteNumber(value.since) ||
    !isFiniteNumber(value.updatedAt) ||
    !isRecord(value.confusions) ||
    !isRecord(value.timing) ||
    !isRecord(value.classes) ||
    !Array.isArray(value.sessions)
  ) {
    return null;
  }
  const confusions: Record<string, number> = {};
  for (const [pair, count] of Object.entries(value.confusions)) {
    if (isFiniteNumber(count)) confusions[pair] = count;
  }
  const timing: Record<string, Timing> = {};
  for (const [key, stat] of Object.entries(value.timing)) {
    if (isTiming(stat)) timing[key] = { n: stat.n, ms: stat.ms };
  }
  const classes: Partial<Record<CharClass, ClassStat>> = {};
  for (const kind of CHAR_CLASSES) {
    const stat = value.classes[kind];
    if (isClassStat(stat)) classes[kind] = stat;
  }
  return {
    since: value.since,
    updatedAt: value.updatedAt,
    confusions,
    timing,
    classes,
    sessions: value.sessions.filter(isSession),
  };
}

export const coachStore = createCollection<CoachState>({
  name: "coach",
  version: 1,
  defaultValue: () => ({ devices: {}, clearedAt: 0 }),
  parse: (data) => {
    if (!isRecord(data) || !isRecord(data.devices)) return null;
    const devices: Record<string, CoachDevice> = {};
    for (const [id, entry] of Object.entries(data.devices)) {
      const device = parseDevice(entry);
      if (device) devices[id] = device;
    }
    return {
      devices,
      clearedAt: isFiniteNumber(data.clearedAt) ? data.clearedAt : 0,
    };
  },
});

// ---------------------------------------------------------------------------
// Enregistrement et fusion
// ---------------------------------------------------------------------------

function addCounts(
  base: Readonly<Record<string, number>>,
  add: Readonly<Record<string, number>>,
): Record<string, number> {
  const out = { ...base };
  for (const [k, n] of Object.entries(add)) out[k] = (out[k] ?? 0) + n;
  return out;
}

function addTimings(
  base: Readonly<Record<string, Timing>>,
  add: Readonly<Record<string, Timing>>,
): Record<string, Timing> {
  const out = { ...base };
  for (const [k, t] of Object.entries(add)) {
    const cur = out[k];
    out[k] = { n: (cur?.n ?? 0) + t.n, ms: (cur?.ms ?? 0) + t.ms };
  }
  return out;
}

function addClasses(
  base: Readonly<Partial<Record<CharClass, ClassStat>>>,
  add: Readonly<Partial<Record<CharClass, ClassStat>>>,
): Partial<Record<CharClass, ClassStat>> {
  const out = { ...base };
  for (const kind of CHAR_CLASSES) {
    const a = out[kind];
    const b = add[kind];
    if (!b) continue;
    out[kind] = {
      attempts: (a?.attempts ?? 0) + b.attempts,
      errors: (a?.errors ?? 0) + b.errors,
      n: (a?.n ?? 0) + b.n,
      ms: (a?.ms ?? 0) + b.ms,
    };
  }
  return out;
}

/** Garde les `limit` paires les plus fréquentes. */
function topPairs(
  counts: Readonly<Record<string, number>>,
  limit: number,
): Record<string, number> {
  const entries = Object.entries(counts);
  if (entries.length <= limit) return { ...counts };
  return Object.fromEntries(
    entries.sort((a, b) => b[1] - a[1]).slice(0, limit),
  );
}

/** Ajoute une partie au journal de cet appareil et sauvegarde. */
export function recordCoach(
  state: Readonly<CoachState>,
  habits: Habits,
  session: Session,
  now: number,
): CoachState {
  const id = deviceId();
  const own: CoachDevice = state.devices[id] ?? {
    since: now,
    updatedAt: now,
    confusions: {},
    timing: {},
    classes: {},
    sessions: [],
  };
  const next: CoachState = {
    devices: {
      ...state.devices,
      [id]: {
        since: own.since,
        updatedAt: now,
        confusions: topPairs(
          addCounts(own.confusions, habits.confusions),
          MAX_CONFUSIONS,
        ),
        timing: addTimings(own.timing, habits.timing),
        classes: addClasses(own.classes, habits.classes),
        sessions: [...own.sessions, session].slice(-MAX_SESSIONS),
      },
    },
    clearedAt: state.clearedAt,
  };
  coachStore.save(next);
  return next;
}

/** Tout le journal, tous appareils confondus. */
export interface CoachTotals {
  confusions: Record<string, number>;
  timing: Record<string, Timing>;
  classes: Partial<Record<CharClass, ClassStat>>;
  /** De la plus ancienne à la plus récente. */
  sessions: Session[];
}

export function coachTotals(state: Readonly<CoachState>): CoachTotals {
  let confusions: Record<string, number> = {};
  let timing: Record<string, Timing> = {};
  let classes: Partial<Record<CharClass, ClassStat>> = {};
  const sessions: Session[] = [];
  for (const device of Object.values(state.devices)) {
    confusions = addCounts(confusions, device.confusions);
    timing = addTimings(timing, device.timing);
    classes = addClasses(classes, device.classes);
    sessions.push(...device.sessions);
  }
  sessions.sort((a, b) => a.at - b.at);
  return {
    confusions,
    timing,
    classes,
    sessions: sessions.slice(-MAX_ALL_SESSIONS),
  };
}

/**
 * Fusion de deux journaux : pour chaque appareil, la version la plus
 * récente. Commutative et idempotente.
 */
export function mergeCoach(
  a: Readonly<CoachState>,
  b: Readonly<CoachState>,
): CoachState {
  const clearedAt = Math.max(a.clearedAt, b.clearedAt);
  const devices: Record<string, CoachDevice> = {};
  for (const source of [a.devices, b.devices]) {
    for (const [id, entry] of Object.entries(source)) {
      if (clearedAt > 0 && entry.since < clearedAt) continue;
      const cur = devices[id];
      const newer =
        !cur ||
        entry.updatedAt > cur.updatedAt ||
        (entry.updatedAt === cur.updatedAt &&
          entry.sessions.length > cur.sessions.length);
      if (newer) devices[id] = entry;
    }
  }
  return { devices, clearedAt };
}
