import { describe, expect, it } from "vitest";
import {
  charClass,
  NO_HABITS,
  PAUSE_MS,
  recordBackspace,
  recordKey,
} from "./habits";

describe("charClass", () => {
  it("range chaque caractère dans sa famille", () => {
    expect(charClass("a")).toBe("lower");
    expect(charClass("A")).toBe("upper");
    expect(charClass("É")).toBe("upper");
    expect(charClass("é")).toBe("accent");
    expect(charClass("ç")).toBe("accent");
    expect(charClass("7")).toBe("digit");
    expect(charClass(",")).toBe("punct");
    expect(charClass(" ")).toBe("space");
  });
});

describe("recordKey", () => {
  it("compte confusions, temps des frappes justes et familles", () => {
    let h = recordKey(NO_HABITS, "a", "a", "a", 1000);
    h = recordKey(h, "é", "e", "é", 1200);
    h = recordKey(h, "é", "é", "é", 1500);
    expect(h.confusions).toEqual({ ée: 1 });
    // Première frappe sans temps ; erreur sans temps.
    expect(h.timing).toEqual({ é: { n: 1, ms: 300 } });
    expect(h.classes.accent).toEqual({ attempts: 2, errors: 1, n: 1, ms: 300 });
    expect(h.classes.lower).toEqual({ attempts: 1, errors: 0, n: 0, ms: 0 });
    expect(h.pauses).toBe(0);
    expect(h.lastKeyAt).toBe(1500);
  });

  it("compte une pause sans fausser le temps de la touche", () => {
    let h = recordKey(NO_HABITS, "a", "a", "a", 0);
    h = recordKey(h, "b", "b", "b", PAUSE_MS + 1);
    expect(h.pauses).toBe(1);
    expect(h.timing.b).toBeUndefined();
  });

  it("compte les retours arrière", () => {
    expect(recordBackspace(recordBackspace(NO_HABITS)).backspaces).toBe(2);
  });
});
