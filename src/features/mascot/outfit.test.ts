import { beforeEach, describe, expect, it } from "vitest";
import {
  collectableEvent,
  collectItem,
  familyOf,
  isItemUnlocked,
  itemById,
  NO_OUTFIT,
  OUTFIT_ITEMS,
  outfitStore,
  resetCollectedCache,
  withoutLapsed,
  type Access,
} from "./outfit";
import { EVENTS } from "./events";

const access = (over: Partial<Access> = {}): Access => ({
  level: 1,
  pro: false,
  classes: false,
  collected: new Set(),
  ...over,
});

function item(id: string) {
  const found = itemById(id);
  if (!found) throw new Error(`accessoire manquant : ${id}`);
  return found;
}

describe("garde-robe de Clac", () => {
  beforeEach(() => {
    localStorage.clear();
    outfitStore.set(NO_OUTFIT);
  });

  it("a des accessoires de chaque famille pour chaque emplacement", () => {
    expect(OUTFIT_ITEMS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(OUTFIT_ITEMS.map((i) => i.id)).size).toBe(
      OUTFIT_ITEMS.length,
    );
    for (const slot of ["head", "eyes", "neck"] as const) {
      const families = new Set(
        OUTFIT_ITEMS.filter((i) => i.slot === slot).map(familyOf),
      );
      expect([...families].sort(), slot).toEqual([
        "class",
        "event",
        "level",
        "pro",
      ]);
    }
  });

  it("a au moins un accessoire pour chaque fête", () => {
    for (const event of EVENTS) {
      expect(
        OUTFIT_ITEMS.some(
          (i) =>
            typeof i.unlock === "object" &&
            "event" in i.unlock &&
            i.unlock.event === event.id,
        ),
        event.id,
      ).toBe(true);
    }
  });

  it("débloque selon le niveau, Pro, Classe ou les fêtes récupérées", () => {
    expect(isItemUnlocked(item("party"), access())).toBe(false);
    expect(isItemUnlocked(item("party"), access({ level: 2 }))).toBe(true);
    expect(isItemUnlocked(item("crown"), access({ level: 50 }))).toBe(false);
    expect(isItemUnlocked(item("crown"), access({ pro: true }))).toBe(true);
    expect(isItemUnlocked(item("whistle"), access({ pro: true }))).toBe(false);
    expect(isItemUnlocked(item("whistle"), access({ classes: true }))).toBe(
      true,
    );
    expect(isItemUnlocked(item("santa"), access({ pro: true }))).toBe(false);
    expect(
      isItemUnlocked(item("santa"), access({ collected: new Set(["santa"]) })),
    ).toBe(true);
  });

  it("ne laisse récupérer un accessoire de fête que pendant la fête", () => {
    expect(collectableEvent(item("santa"), new Date(2026, 11, 20))).toBe(
      "christmas",
    );
    expect(collectableEvent(item("santa"), new Date(2027, 1, 3))).toBeNull();
    expect(collectableEvent(item("kufi"), new Date(2027, 1, 20))).toBe(
      "ramadan",
    );
    expect(collectableEvent(item("crown"), new Date(2026, 11, 20))).toBeNull();
  });

  it("garde pour toujours les accessoires de fête récupérés", () => {
    collectItem("santa");
    resetCollectedCache();
    expect(
      JSON.parse(localStorage.getItem("frappe.clac-collected") ?? "null"),
    ).toEqual({ version: 1, data: ["santa"] });
  });

  it("garde la tenue et prévient les mascottes", () => {
    let calls = 0;
    const stop = outfitStore.subscribe(() => {
      calls++;
    });
    outfitStore.set({ head: "crown", eyes: "round", neck: null });
    stop();
    expect(calls).toBe(1);
    expect(localStorage.getItem("frappe.clac-head")).toBe("crown");
    expect(outfitStore.get()).toEqual({
      head: "crown",
      eyes: "round",
      neck: null,
    });
  });

  it("retire les accessoires d'un abonnement terminé", () => {
    expect(
      withoutLapsed(
        { head: "crown", eyes: "round", neck: "wax" },
        { pro: false, classes: false },
      ),
    ).toEqual({ head: null, eyes: "round", neck: null });
    expect(
      withoutLapsed(
        { head: "classCap", eyes: "teacher", neck: "garland" },
        { pro: true, classes: false },
      ),
    ).toEqual({ head: null, eyes: null, neck: "garland" });
  });
});
