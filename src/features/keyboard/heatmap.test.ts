import { beforeEach, describe, expect, it } from "vitest";
import { deviceId } from "../../shared/id";
import {
  clearHeatmap,
  errorRate,
  heatmapTotals,
  loadHeatmap,
  mergeHeatmaps,
  recordKeyStats,
  weakKeys,
  type HeatmapState,
} from "./heatmap";

const empty = (): HeatmapState => ({ devices: {}, clearedAt: 0 });

describe("heatmap", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("ajoute les stats d'une partie aux compteurs de l'appareil", () => {
    const first = recordKeyStats(
      empty(),
      { a: { attempts: 10, errors: 2 } },
      100,
    );
    const next = recordKeyStats(
      first,
      { a: { attempts: 5, errors: 1 }, b: { attempts: 3, errors: 3 } },
      200,
    );

    expect(heatmapTotals(next)).toEqual({
      a: { attempts: 15, errors: 3 },
      b: { attempts: 3, errors: 3 },
    });
    expect(next.devices[deviceId()]).toMatchObject({
      since: 100,
      updatedAt: 200,
    });
    expect(loadHeatmap()).toEqual(next);
    expect(heatmapTotals(first)).toEqual({ a: { attempts: 10, errors: 2 } });
  });

  it("reprend la carte de l'ancienne version", () => {
    localStorage.setItem(
      "frappe.heatmap.v1",
      JSON.stringify({ e: { attempts: 9, errors: 4 } }),
    );
    const state = loadHeatmap();
    expect(heatmapTotals(state)).toEqual({ e: { attempts: 9, errors: 4 } });
    expect(Object.keys(state.devices)).toEqual([deviceId()]);
  });

  it("renvoie une heatmap vide si le stockage est corrompu", () => {
    localStorage.setItem("frappe.heatmap.v1", "{pas du json");
    expect(heatmapTotals(loadHeatmap())).toEqual({});
  });

  it("efface la heatmap en retenant la date", () => {
    recordKeyStats(empty(), { a: { attempts: 1, errors: 0 } }, 1);
    expect(clearHeatmap(50)).toEqual({ devices: {}, clearedAt: 50 });
    expect(loadHeatmap()).toEqual({ devices: {}, clearedAt: 50 });
  });

  it("ignore les touches avec trop peu d'essais", () => {
    expect(errorRate(undefined)).toBe(0);
    expect(errorRate({ attempts: 2, errors: 2 })).toBe(0);
    expect(errorRate({ attempts: 4, errors: 1 })).toBe(0.25);
  });
});

describe("fusion des heatmaps", () => {
  const pc: HeatmapState = {
    devices: {
      pc: { since: 1, updatedAt: 10, keys: { a: { attempts: 10, errors: 2 } } },
    },
    clearedAt: 0,
  };
  const web: HeatmapState = {
    devices: {
      web: { since: 2, updatedAt: 8, keys: { a: { attempts: 4, errors: 1 } } },
      // Ancienne version des compteurs du PC, déjà connue du web.
      pc: { since: 1, updatedAt: 5, keys: { a: { attempts: 6, errors: 1 } } },
    },
    clearedAt: 0,
  };

  it("additionne les appareils sans compter deux fois", () => {
    expect(heatmapTotals(mergeHeatmaps(pc, web))).toEqual({
      a: { attempts: 14, errors: 3 },
    });
  });

  it("est commutative et idempotente", () => {
    const merged = mergeHeatmaps(pc, web);
    expect(mergeHeatmaps(web, pc)).toEqual(merged);
    expect(mergeHeatmaps(merged, web)).toEqual(merged);
    expect(mergeHeatmaps(merged, merged)).toEqual(merged);
  });

  it("n'annule pas un effacement fait sur un autre appareil", () => {
    const cleared: HeatmapState = {
      devices: {
        web: {
          since: 20,
          updatedAt: 25,
          keys: { z: { attempts: 1, errors: 1 } },
        },
      },
      clearedAt: 20,
    };
    const merged = mergeHeatmaps(pc, cleared);
    expect(heatmapTotals(merged)).toEqual({ z: { attempts: 1, errors: 1 } });
    expect(merged.clearedAt).toBe(20);
  });
});

describe("weakKeys", () => {
  it("garde les touches les plus ratées, avec un poids relatif", () => {
    const focus = weakKeys(
      {
        a: { attempts: 10, errors: 5 },
        b: { attempts: 10, errors: 1 },
        c: { attempts: 10, errors: 0 },
        d: { attempts: 2, errors: 2 }, // trop peu d'essais
        " ": { attempts: 10, errors: 9 }, // l'espace n'oriente pas le choix des mots
        e: { attempts: 10, errors: 3 },
      },
      2,
    );
    expect(focus).toEqual({ a: 1, e: 0.6 });
  });

  it("ne renvoie rien sans données fiables", () => {
    expect(weakKeys({})).toEqual({});
    expect(weakKeys({ a: { attempts: 10, errors: 0 } })).toEqual({});
  });
});
