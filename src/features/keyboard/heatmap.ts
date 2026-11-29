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
