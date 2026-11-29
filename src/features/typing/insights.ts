import type { KeyStats, Sample } from "./engine";

/**
 * Régularité de la frappe, de 0 à 100 % : 100 % = vitesse identique à chaque
 * instant. Calculée à partir du coefficient de variation de la vitesse brute
 * entre deux mesures successives. `null` si la partie est trop courte.
 */
export function consistency(samples: readonly Sample[]): number | null {
  const speeds: number[] = [];
  let prevMs = 0;
  let prevTyped = 0;
  for (const sample of samples) {
    const dt = sample.elapsedMs - prevMs;
    // Ignore les fins de partie de moins d'une demi-seconde, trop bruitées.
    if (dt >= 500) speeds.push((sample.typed - prevTyped) / dt);
    prevMs = sample.elapsedMs;
    prevTyped = sample.typed;
  }
  if (speeds.length < 2) return null;

  const mean = speeds.reduce((sum, v) => sum + v, 0) / speeds.length;
  if (mean <= 0) return 0;
  const variance =
    speeds.reduce((sum, v) => sum + (v - mean) ** 2, 0) / speeds.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
}

export interface MissedKey {
  key: string;
  errors: number;
}

/** Touches les plus ratées pendant la partie (la plus ratée d'abord). */
export function missedKeys(stats: KeyStats, limit = 3): MissedKey[] {
  return Object.entries(stats)
    .filter(([, s]) => s.errors > 0)
    .map(([key, s]) => ({ key, errors: s.errors }))
    .sort((a, b) => b.errors - a.errors || a.key.localeCompare(b.key))
    .slice(0, limit);
}
