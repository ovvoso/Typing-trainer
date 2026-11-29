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
