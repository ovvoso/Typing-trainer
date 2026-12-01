import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { deviceId } from "../../shared/id";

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

/** Compteurs d'erreurs d'un appareil, depuis `since`. */
export interface DeviceHeatmap {
  /** Début de ces compteurs (création ou dernier effacement). */
  since: number;
  updatedAt: number;
  keys: Heatmap;
}

/**
 * Carte des erreurs, par appareil : chaque appareil ne fait qu'augmenter ses
 * propres compteurs, et la fusion garde la version la plus récente de chacun.
 * Additionner les appareils ne compte donc jamais deux fois la même frappe.
 */
export interface HeatmapState {
  devices: Record<string, DeviceHeatmap>;
  /** Dernier effacement : les compteurs plus anciens sont ignorés. */
  clearedAt: number;
}

function parseKeys(data: unknown): Heatmap | null {
  if (!isRecord(data)) return null;
  const out: Heatmap = {};
  for (const [key, stat] of Object.entries(data)) {
    if (isKeyStat(stat)) out[key] = stat;
  }
  return out;
}

function isDeviceHeatmap(value: unknown): value is DeviceHeatmap {
  return (
    isRecord(value) &&
    isFiniteNumber(value.since) &&
    isFiniteNumber(value.updatedAt) &&
    isRecord(value.keys)
  );
}

/** Version 1 : une seule carte, attribuée à cet appareil. */
function migrateV1(data: unknown): unknown {
  const keys = parseKeys(data);
  if (keys === null) return data;
  return {
    devices: { [deviceId()]: { since: 0, updatedAt: 0, keys } },
    clearedAt: 0,
  };
}

export const heatmapStore = createCollection<HeatmapState>({
  name: "heatmap",
  version: 2,
  legacyKey: "frappe.heatmap.v1",
  defaultValue: () => ({ devices: {}, clearedAt: 0 }),
  migrations: { 1: migrateV1 },
  parse: (data) => {
    if (!isRecord(data) || !isRecord(data.devices)) return null;
    const devices: Record<string, DeviceHeatmap> = {};
    for (const [id, entry] of Object.entries(data.devices)) {
      if (!isDeviceHeatmap(entry)) continue;
      const keys = parseKeys(entry.keys);
      if (keys) devices[id] = { ...entry, keys };
    }
    return {
      devices,
      clearedAt: isFiniteNumber(data.clearedAt) ? data.clearedAt : 0,
    };
  },
});

export function loadHeatmap(): HeatmapState {
  return heatmapStore.load();
}

function addKeys(base: Readonly<Heatmap>, add: Readonly<Heatmap>): Heatmap {
  const out: Heatmap = { ...base };
  for (const [k, s] of Object.entries(add)) {
    const cur = out[k] ?? { attempts: 0, errors: 0 };
    out[k] = {
      attempts: cur.attempts + s.attempts,
      errors: cur.errors + s.errors,
    };
  }
  return out;
}

/** Carte cumulée de tous les appareils. */
export function heatmapTotals(state: Readonly<HeatmapState>): Heatmap {
  let total: Heatmap = {};
  for (const device of Object.values(state.devices)) {
    total = addKeys(total, device.keys);
  }
  return total;
}

/** Ajoute les stats d'une partie aux compteurs de cet appareil et sauvegarde. */
export function recordKeyStats(
  state: Readonly<HeatmapState>,
  run: Readonly<Heatmap>,
  now: number,
): HeatmapState {
  const id = deviceId();
  const own = state.devices[id] ?? { since: now, updatedAt: now, keys: {} };
  const next: HeatmapState = {
    devices: {
      ...state.devices,
      [id]: { since: own.since, updatedAt: now, keys: addKeys(own.keys, run) },
    },
    clearedAt: state.clearedAt,
  };
  heatmapStore.save(next);
  return next;
}

export function clearHeatmap(now: number): HeatmapState {
  const next: HeatmapState = { devices: {}, clearedAt: now };
  heatmapStore.save(next);
  return next;
}

/** Total des essais : départage deux versions d'un même compteur. */
function attempts(device: DeviceHeatmap): number {
  let total = 0;
  for (const stat of Object.values(device.keys)) total += stat.attempts;
  return total;
}

/**
 * Fusion de deux cartes (ex. deux appareils) : pour chaque appareil, la
 * version la plus récente de ses compteurs, sauf ceux antérieurs au dernier
 * effacement. Commutative et idempotente.
 */
export function mergeHeatmaps(
  a: Readonly<HeatmapState>,
  b: Readonly<HeatmapState>,
): HeatmapState {
  const clearedAt = Math.max(a.clearedAt, b.clearedAt);
  const devices: Record<string, DeviceHeatmap> = {};
  for (const source of [a.devices, b.devices]) {
    for (const [id, entry] of Object.entries(source)) {
      if (clearedAt > 0 && entry.since < clearedAt) continue;
      const cur = devices[id];
      const newer =
        !cur ||
        entry.updatedAt > cur.updatedAt ||
        (entry.updatedAt === cur.updatedAt && attempts(entry) > attempts(cur));
      if (newer) devices[id] = entry;
    }
  }
  return { devices, clearedAt };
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
