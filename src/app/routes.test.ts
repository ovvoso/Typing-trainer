import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROUTE,
  hrefFor,
  parseHash,
  routeFromHash,
  ROUTES,
} from "./routes";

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

  it("donne une adresse à chaque leçon", () => {
    expect(parseHash(hrefFor("lessons", "l4"))).toEqual({
      route: "lessons",
      lessonId: "l4",
    });
    expect(parseHash("#/lecons")).toEqual({
      route: "lessons",
      lessonId: null,
    });
    expect(parseHash("#/lecons/")).toEqual({
      route: "lessons",
      lessonId: null,
    });
  });
});
