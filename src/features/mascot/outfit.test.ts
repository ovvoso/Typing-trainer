import { beforeEach, describe, expect, it } from "vitest";
import {
  isItemUnlocked,
  itemById,
  NO_OUTFIT,
  OUTFIT_ITEMS,
  outfitStore,
  withoutPro,
} from "./outfit";

describe("garde-robe de Clac", () => {
  beforeEach(() => {
    localStorage.clear();
    outfitStore.set(NO_OUTFIT);
  });

  it("a des accessoires gratuits et Pro pour chaque emplacement", () => {
    for (const slot of ["head", "eyes", "neck"] as const) {
      const items = OUTFIT_ITEMS.filter((i) => i.slot === slot);
      expect(
        items.some((i) => i.unlock !== "pro"),
        slot,
      ).toBe(true);
      expect(
        items.some((i) => i.unlock === "pro"),
        slot,
      ).toBe(true);
    }
  });

  it("débloque selon le niveau ou frappe Pro", () => {
    const party = itemById("party");
    const crown = itemById("crown");
    if (!party || !crown) throw new Error("accessoire manquant");
    expect(isItemUnlocked(party, 1, false)).toBe(false);
    expect(isItemUnlocked(party, 2, false)).toBe(true);
    expect(isItemUnlocked(crown, 50, false)).toBe(false);
    expect(isItemUnlocked(crown, 1, true)).toBe(true);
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

  it("retire les accessoires Pro à la fin de l'abonnement", () => {
    expect(withoutPro({ head: "crown", eyes: "round", neck: "wax" })).toEqual({
      head: null,
      eyes: "round",
      neck: null,
    });
  });
});
