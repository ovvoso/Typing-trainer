import { describe, expect, it } from "vitest";
import { DEFAULT_ROUTE, hrefFor, routeFromHash, ROUTES } from "./routes";

describe("routes", () => {
  it("fait l'aller-retour entre onglet et adresse", () => {
    for (const route of ROUTES) {
      expect(routeFromHash(hrefFor(route))).toBe(route);
    }
  });

  it("retombe sur les leçons (accueil) pour une adresse inconnue", () => {
    expect(routeFromHash("")).toBe(DEFAULT_ROUTE);
    expect(routeFromHash("#/inconnu")).toBe(DEFAULT_ROUTE);
  });
});
