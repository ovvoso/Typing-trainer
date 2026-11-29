import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";

export interface RunResult {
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
    (value.mode === "time" || value.mode === "words") &&
    NUMERIC_FIELDS.every((field) => isFiniteNumber(value[field]))
  );
}

const historyStore = createCollection<RunResult[]>({
  name: "history",
  version: 1,
  legacyKey: "frappe.history.v1",
  defaultValue: () => [],
  // Une entrée abîmée ne doit pas faire perdre tout l'historique.
  parse: (data) => (Array.isArray(data) ? data.filter(isRunResult) : null),
});

export function loadHistory(): RunResult[] {
  return historyStore.load();
}

export function saveRun(run: RunResult): RunResult[] {
  const history = [...loadHistory(), run].slice(-HISTORY_LIMIT);
  historyStore.save(history);
  return history;
}

export function bestWpm(history: readonly RunResult[]): number {
  return history.reduce((max, r) => Math.max(max, r.wpm), 0);
}

export function clearHistory(): RunResult[] {
  historyStore.clear();
  return [];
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
