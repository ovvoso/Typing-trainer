import type { EngineState } from "../typing/engine";
import { selectStats } from "../typing/engine";
import type { Session, SessionKind } from "./journal";

/** Mots par minute pour `chars` caractères en `ms` millisecondes. */
function wpmOf(chars: number, ms: number): number {
  return ms > 0 ? Math.round(chars / 5 / (ms / 60_000)) : 0;
}

/**
 * Vitesse des deux moitiés de la partie et régularité du rythme, à partir
 * des mesures prises chaque seconde.
 */
function rhythm(state: Readonly<EngineState>): {
  first: number;
  last: number;
  steady: number;
} {
  const { samples } = state;
  const end = samples[samples.length - 1];
  if (!end || end.elapsedMs <= 0) return { first: 0, last: 0, steady: 100 };
  const half = end.elapsedMs / 2;
  const middle = samples.find((s) => s.elapsedMs >= half) ?? samples[0] ?? end;
  const first = wpmOf(middle.typed, middle.elapsedMs);
  const last = wpmOf(
    end.typed - middle.typed,
    end.elapsedMs - middle.elapsedMs,
  );
  // Caractères tapés chaque seconde (sans la dernière, souvent partielle).
  const perSecond: number[] = [];
  for (let i = 1; i < samples.length - 1; i++) {
    const cur = samples[i];
    const prev = samples[i - 1];
    if (cur && prev) perSecond.push(cur.typed - prev.typed);
  }
  if (perSecond.length < 3) return { first, last, steady: 100 };
  const mean = perSecond.reduce((a, b) => a + b, 0) / perSecond.length;
  if (mean <= 0) return { first, last, steady: 0 };
  const variance =
    perSecond.reduce((a, b) => a + (b - mean) ** 2, 0) / perSecond.length;
  const cv = Math.sqrt(variance) / mean;
  return {
    first,
    last: middle === end ? first : last,
    steady: Math.max(0, Math.min(100, Math.round(100 - cv * 100))),
  };
}

export function summarizeSession(
  state: Readonly<EngineState>,
  kind: SessionKind,
  at: number,
): Session {
  const stats = selectStats(state);
  const ms =
    state.startedAt !== null && state.finishedAt !== null
      ? state.finishedAt - state.startedAt
      : 0;
  return {
    at,
    kind,
    wpm: stats.wpm,
    acc: stats.accuracy,
    ms: Math.round(ms),
    chars: state.input.length,
    errors: state.incorrectKeystrokes,
    backspaces: state.habits.backspaces,
    pauses: state.habits.pauses,
    ...rhythm(state),
  };
}
