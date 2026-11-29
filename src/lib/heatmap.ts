export interface KeyStat {
  attempts: number;
  errors: number;
}
export type Heatmap = Record<string, KeyStat>;

const KEY = "frappe.heatmap.v1";

export function loadHeatmap(): Heatmap {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Heatmap) : {};
  } catch {
    return {};
  }
}

/** Fusionne les stats d'une partie dans la heatmap cumulée et sauvegarde. */
export function mergeHeatmap(base: Heatmap, run: Heatmap): Heatmap {
  const out: Heatmap = { ...base };
  for (const [k, s] of Object.entries(run)) {
    const cur = out[k] ?? { attempts: 0, errors: 0 };
    out[k] = {
      attempts: cur.attempts + s.attempts,
      errors: cur.errors + s.errors,
    };
  }
  localStorage.setItem(KEY, JSON.stringify(out));
  return out;
}

export function clearHeatmap(): Heatmap {
  localStorage.removeItem(KEY);
  return {};
}

/** Taux d'erreur d'une touche (0 si trop peu d'essais pour être fiable). */
export function errorRate(stat: KeyStat | undefined, minAttempts = 3): number {
  if (!stat || stat.attempts < minAttempts) return 0;
  return stat.errors / stat.attempts;
}
