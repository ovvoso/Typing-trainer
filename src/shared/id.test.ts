import { describe, expect, it } from "vitest";
import { deviceId, newId } from "./id";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("identifiants", () => {
  it("génère des UUID v4 différents", () => {
    const a = newId();
    expect(a).toMatch(UUID);
    expect(newId()).not.toBe(a);
  });

  it("fonctionne sans crypto.randomUUID (contexte non sécurisé)", () => {
    const own = Object.getOwnPropertyDescriptor(crypto, "randomUUID");
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });
    try {
      expect(newId()).toMatch(UUID);
    } finally {
      if (own) Object.defineProperty(crypto, "randomUUID", own);
      else Reflect.deleteProperty(crypto, "randomUUID");
    }
  });

  it("garde le même identifiant d'appareil", () => {
    const id = deviceId();
    expect(id).toMatch(UUID);
    expect(deviceId()).toBe(id);
    expect(localStorage.getItem("frappe.device")).toBe(id);
  });
});
