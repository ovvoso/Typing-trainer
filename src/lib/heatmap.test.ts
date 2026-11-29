import { beforeEach, describe, expect, it } from "vitest";
import { clearHeatmap, errorRate, loadHeatmap, mergeHeatmap } from "./heatmap";

describe("heatmap", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("fusionne les stats d'une partie et les persiste", () => {
    const base = { a: { attempts: 10, errors: 2 } };
    const merged = mergeHeatmap(base, {
      a: { attempts: 5, errors: 1 },
      b: { attempts: 3, errors: 3 },
    });

    expect(merged).toEqual({
      a: { attempts: 15, errors: 3 },
      b: { attempts: 3, errors: 3 },
    });
    expect(loadHeatmap()).toEqual(merged);
    expect(base).toEqual({ a: { attempts: 10, errors: 2 } });
  });

  it("renvoie une heatmap vide si le stockage est corrompu", () => {
    localStorage.setItem("frappe.heatmap.v1", "{pas du json");
    expect(loadHeatmap()).toEqual({});
  });

  it("efface la heatmap", () => {
    mergeHeatmap({}, { a: { attempts: 1, errors: 0 } });
    expect(clearHeatmap()).toEqual({});
    expect(loadHeatmap()).toEqual({});
  });

  it("ignore les touches avec trop peu d'essais", () => {
    expect(errorRate(undefined)).toBe(0);
    expect(errorRate({ attempts: 2, errors: 2 })).toBe(0);
    expect(errorRate({ attempts: 4, errors: 1 })).toBe(0.25);
  });
});
