import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCollection, createPreference } from "./storage";

const isNumberArray = (data: unknown): data is number[] =>
  Array.isArray(data) && data.every((n) => typeof n === "number");
const parseNumbers = (data: unknown): number[] | null =>
  isNumberArray(data) ? data : null;

describe("collections versionnées", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("enregistre les données dans une enveloppe versionnée", () => {
    const store = createCollection({
      name: "test",
      version: 1,
      defaultValue: () => [] as number[],
      parse: parseNumbers,
    });

    expect(store.load()).toEqual([]);
    store.save([1, 2]);
    expect(localStorage.getItem("frappe.test")).toBe(
      JSON.stringify({ version: 1, data: [1, 2] }),
    );
    expect(store.load()).toEqual([1, 2]);

    store.clear();
    expect(store.load()).toEqual([]);
  });

  it("reprend une ancienne clé, la convertit puis la supprime", () => {
    localStorage.setItem("frappe.test.v1", "[4,5]");
    const store = createCollection({
      name: "test",
      version: 1,
      legacyKey: "frappe.test.v1",
      defaultValue: () => [] as number[],
      parse: parseNumbers,
    });

    expect(store.load()).toEqual([4, 5]);
    expect(localStorage.getItem("frappe.test.v1")).toBeNull();
    expect(localStorage.getItem("frappe.test")).toBe(
      JSON.stringify({ version: 1, data: [4, 5] }),
    );
  });

  it("applique les migrations dans l'ordre et réécrit au nouveau format", () => {
    localStorage.setItem(
      "frappe.test",
      JSON.stringify({ version: 1, data: [1, 2] }),
    );
    const store = createCollection({
      name: "test",
      version: 3,
      defaultValue: () => [] as number[],
      parse: parseNumbers,
      migrations: {
        1: (data) => (data as number[]).map((n) => n * 10),
        2: (data) => [...(data as number[]), 0],
      },
    });

    expect(store.load()).toEqual([10, 20, 0]);
    expect(localStorage.getItem("frappe.test")).toBe(
      JSON.stringify({ version: 3, data: [10, 20, 0] }),
    );
  });

  it("ignore sans les écraser les données d'une version plus récente", () => {
    const future = JSON.stringify({ version: 9, data: "?" });
    localStorage.setItem("frappe.test", future);
    const store = createCollection({
      name: "test",
      version: 1,
      defaultValue: () => [] as number[],
      parse: parseNumbers,
    });

    expect(store.load()).toEqual([]);
    expect(localStorage.getItem("frappe.test")).toBe(future);
  });

  it("retombe sur la valeur par défaut si les données sont corrompues", () => {
    const store = createCollection({
      name: "test",
      version: 1,
      defaultValue: () => [] as number[],
      parse: parseNumbers,
    });

    localStorage.setItem("frappe.test", "{pas du json");
    expect(store.load()).toEqual([]);

    localStorage.setItem(
      "frappe.test",
      JSON.stringify({ version: 1, data: ["x"] }),
    );
    expect(store.load()).toEqual([]);
  });

  it("ne plante pas si le stockage est indisponible", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const store = createCollection({
      name: "test",
      version: 1,
      defaultValue: () => [] as number[],
      parse: parseNumbers,
    });

    expect(store.load()).toEqual([]);
    expect(() => {
      store.save([1]);
    }).not.toThrow();
  });
});

describe("enveloppes reçues d'ailleurs", () => {
  const store = createCollection({
    name: "remote",
    version: 2,
    defaultValue: () => [] as number[],
    parse: parseNumbers,
    migrations: {
      1: (data: unknown) => (isNumberArray(data) ? [0, ...data] : data),
    },
  });

  it("encode au même format que le stockage local", () => {
    expect(store.encode([1])).toEqual({ version: 2, data: [1] });
  });

  it("migre, refuse les données abîmées et signale une version plus récente", () => {
    expect(store.decode({ version: 1, data: [5] })).toEqual({
      status: "ok",
      value: [0, 5],
    });
    expect(store.decode({ version: 2, data: "x" })).toEqual({
      status: "invalid",
    });
    expect(store.decode("x")).toEqual({ status: "invalid" });
    expect(store.decode({ version: 3, data: [] })).toEqual({
      status: "newer",
    });
  });
});

describe("préférences", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("lit, valide et enregistre une valeur texte", () => {
    const pref = createPreference(
      "lang",
      "fr",
      (v): v is "fr" | "en" => v === "fr" || v === "en",
    );

    expect(pref.load()).toBe("fr");
    pref.save("en");
    expect(localStorage.getItem("frappe.lang")).toBe("en");
    expect(pref.load()).toBe("en");

    localStorage.setItem("frappe.lang", "klingon");
    expect(pref.load()).toBe("fr");
  });
});
