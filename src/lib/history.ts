export interface RunResult {
  date: number;
  mode: "time" | "words";
  amount: number; // secondes ou nombre de mots
  wpm: number;
  raw: number;
  accuracy: number;
  chars: number;
  errors: number;
}

const KEY = "frappe.history.v1";

export function loadHistory(): RunResult[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as RunResult[]) : [];
  } catch {
    return [];
  }
}

export function saveRun(run: RunResult): RunResult[] {
  const history = [...loadHistory(), run].slice(-100);
  localStorage.setItem(KEY, JSON.stringify(history));
  return history;
}

export function bestWpm(history: RunResult[]): number {
  return history.reduce((max, r) => Math.max(max, r.wpm), 0);
}

export function clearHistory(): RunResult[] {
  localStorage.removeItem(KEY);
  return [];
}
