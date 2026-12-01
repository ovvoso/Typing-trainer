import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { newId } from "../../shared/id";

export interface RunResult {
  /** Identifiant unique : une même partie n'est jamais comptée deux fois. */
  id: string;
  date: number;
  mode: "time" | "words";
  /** Secondes ou nombre de mots. */
  amount: number;
  wpm: number;
  raw: number;
  accuracy: number;
  chars: number;
  errors: number;
}

export interface HistoryState {
  /** Parties, de la plus ancienne à la plus récente. */
  runs: RunResult[];
  /**
   * Date du dernier effacement (0 si jamais). Les parties antérieures sont
   * ignorées à la fusion : un effacement fait sur un appareil n'est pas annulé
   * par les données d'un autre.
   */
  clearedAt: number;
}

/** Nombre maximal de parties conservées. */
export const HISTORY_LIMIT = 100;

const NUMERIC_FIELDS = [
  "date",
  "amount",
  "wpm",
  "raw",
  "accuracy",
  "chars",
  "errors",
] as const;

function isRunResult(value: unknown): value is RunResult {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id !== "" &&
    (value.mode === "time" || value.mode === "words") &&
    NUMERIC_FIELDS.every((field) => isFiniteNumber(value[field]))
  );
}

/**
 * Version 1 : tableau de parties sans identifiant. On leur donne un
 * identifiant déterministe, pour qu'une même ancienne partie importée deux
 * fois reste une seule partie.
 */
function migrateV1(data: unknown): unknown {
  if (!Array.isArray(data)) return data;
  const runs = data.map((run: unknown) =>
    isRecord(run)
      ? {
          ...run,
          id: `v1-${String(run.date)}-${String(run.mode)}-${String(run.amount)}-${String(run.wpm)}`,
        }
      : run,
  );
  return { runs, clearedAt: 0 };
}

export const historyStore = createCollection<HistoryState>({
  name: "history",
  version: 2,
  legacyKey: "frappe.history.v1",
  defaultValue: () => ({ runs: [], clearedAt: 0 }),
  migrations: { 1: migrateV1 },
  parse: (data) => {
    if (!isRecord(data) || !Array.isArray(data.runs)) return null;
    return {
      // Une entrée abîmée ne doit pas faire perdre tout l'historique.
      runs: data.runs.filter(isRunResult),
      clearedAt: isFiniteNumber(data.clearedAt) ? data.clearedAt : 0,
    };
  },
});

export function loadHistory(): HistoryState {
  return historyStore.load();
}

export function saveRun(
  state: HistoryState,
  run: Omit<RunResult, "id">,
): HistoryState {
  const next: HistoryState = {
    runs: [...state.runs, { ...run, id: newId() }].slice(-HISTORY_LIMIT),
    clearedAt: state.clearedAt,
  };
  historyStore.save(next);
  return next;
}

export function bestWpm(history: readonly RunResult[]): number {
  return history.reduce((max, r) => Math.max(max, r.wpm), 0);
}

export function clearHistory(now: number): HistoryState {
  const next: HistoryState = { runs: [], clearedAt: now };
  historyStore.save(next);
  return next;
}

/**
 * Fusion de deux historiques (ex. deux appareils) : union des parties par
 * identifiant, sans celles effacées entre-temps. Commutative et idempotente :
 * fusionner plusieurs fois les mêmes données ne change rien.
 */
export function mergeHistory(
  a: Readonly<HistoryState>,
  b: Readonly<HistoryState>,
): HistoryState {
  const clearedAt = Math.max(a.clearedAt, b.clearedAt);
  const byId = new Map<string, RunResult>();
  for (const run of [...a.runs, ...b.runs]) {
    if (clearedAt === 0 || run.date > clearedAt) byId.set(run.id, run);
  }
  const runs = [...byId.values()]
    .sort((x, y) => x.date - y.date || (x.id < y.id ? -1 : 1))
    .slice(-HISTORY_LIMIT);
  return { runs, clearedAt };
}

export interface RunComparison {
  /** Moyenne des parties précédentes du même mode (même durée / nombre de mots). */
  average: number | null;
  /** Record précédent sur ce même mode. */
  previousBest: number | null;
  isRecord: boolean;
}

/** Compare une partie aux précédentes du même mode, avant de l'enregistrer. */
export function compareRun(
  history: readonly RunResult[],
  run: Pick<RunResult, "mode" | "amount" | "wpm">,
): RunComparison {
  const same = history.filter(
    (r) => r.mode === run.mode && r.amount === run.amount,
  );
  if (same.length === 0) {
    return { average: null, previousBest: null, isRecord: false };
  }
  const average = Math.round(
    same.reduce((sum, r) => sum + r.wpm, 0) / same.length,
  );
  const previousBest = bestWpm(same);
  return { average, previousBest, isRecord: run.wpm > previousBest };
}
