import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";

export interface KeyStat {
  attempts: number;
  errors: number;
}
export type Heatmap = Record<string, KeyStat>;

function isKeyStat(value: unknown): value is KeyStat {
  return (
    isRecord(value) &&
    isFiniteNumber(value.attempts) &&
    isFiniteNumber(value.errors)
  );
}

const heatmapStore = createCollection<Heatmap>({
  name: "heatmap",
  version: 1,
  legacyKey: "frappe.heatmap.v1",
  defaultValue: () => ({}),
  parse: (data) => {
    if (!isRecord(data)) return null;
    const out: Heatmap = {};
    for (const [key, stat] of Object.entries(data)) {
      if (isKeyStat(stat)) out[key] = stat;
    }
    return out;
  },
});

export function loadHeatmap(): Heatmap {
  return heatmapStore.load();
}

/** Fusionne les stats d'une partie dans la heatmap cumulée et sauvegarde. */
export function mergeHeatmap(
  base: Readonly<Heatmap>,
  run: Readonly<Heatmap>,
): Heatmap {
  const out: Heatmap = { ...base };
  for (const [k, s] of Object.entries(run)) {
    const cur = out[k] ?? { attempts: 0, errors: 0 };
    out[k] = {
      attempts: cur.attempts + s.attempts,
      errors: cur.errors + s.errors,
    };
  }
  heatmapStore.save(out);
  return out;
}

export function clearHeatmap(): Heatmap {
  heatmapStore.clear();
  return {};
}

/** Taux d'erreur d'une touche (0 si trop peu d'essais pour être fiable). */
export function errorRate(stat: KeyStat | undefined, minAttempts = 3): number {
  if (!stat || stat.attempts < minAttempts) return 0;
  return stat.errors / stat.attempts;
}

/**
 * Les `limit` touches les plus ratées (taux d'erreur fiable > 0), avec un poids
 * relatif entre 0 et 1 (1 = la touche la plus ratée). Sert au mode
 * « touches faibles » pour orienter le choix des mots.
 */
export function weakKeys(
  heatmap: Readonly<Heatmap>,
  limit = 5,
): Record<string, number> {
  const ranked = Object.entries(heatmap)
    .filter(([key]) => key !== " ")
    .map(([key, stat]) => [key, errorRate(stat)] as const)
    .filter(([, rate]) => rate > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  const max = ranked[0]?.[1] ?? 0;
  const out: Record<string, number> = {};
  for (const [key, rate] of ranked) out[key] = rate / max;
  return out;
}
