import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROUTE,
  classHref,
  hrefFor,
  EXTRA_ROUTES,
  MORE_ROUTES,
  NAV_ROUTES,
  navRouteOf,
  parseHash,
  routeFromHash,
  ROUTES,
  TAB_ROUTES,
} from "./routes";

describe("routes", () => {
  it("fait l'aller-retour entre onglet et adresse", () => {
    for (const route of ROUTES) {
      expect(routeFromHash(hrefFor(route))).toBe(route);
    }
  });

  it("ouvre l'accueil (les leçons) sans adresse", () => {
    for (const hash of ["", "#", "#/"]) {
      expect(parseHash(hash)).toEqual({
        route: DEFAULT_ROUTE,
        lessonId: null,
        notFound: false,
      });
    }
  });

  it("signale une page introuvable", () => {
    expect(parseHash("#/inconnu").notFound).toBe(true);
    expect(parseHash("#/lecons", "/ancienne-page").notFound).toBe(true);
    expect(parseHash("#/lecons", "/index.html").notFound).toBe(false);
  });

  it("ne prend pas un retour de connexion pour une page introuvable", () => {
    expect(parseHash("#access_token=abc&type=recovery").notFound).toBe(false);
    expect(parseHash("#error=access_denied").notFound).toBe(false);
  });

  it("ouvre une classe ou un lien d'invitation", () => {
    expect(parseHash(classHref("abc-123"))).toMatchObject({
      route: "classes",
      sub: "abc-123",
    });
    expect(parseHash(classHref("rejoindre/ABCDEFGH")).sub).toBe(
      "rejoindre/ABCDEFGH",
    );
    expect(parseHash("#/classes").sub).toBeUndefined();
  });

  it("donne une adresse à chaque leçon", () => {
    expect(parseHash(hrefFor("lessons", "l4"))).toEqual({
      route: "lessons",
      lessonId: "l4",
      notFound: false,
    });
    expect(parseHash("#/lecons")).toEqual({
      route: "lessons",
      lessonId: null,
      notFound: false,
    });
    expect(parseHash("#/lecons/")).toEqual({
      route: "lessons",
      lessonId: null,
      notFound: false,
    });
  });
});

describe("navigation", () => {
  it("met chaque page de la barre latérale dans un onglet ou dans « Plus »", () => {
    expect([...TAB_ROUTES, ...MORE_ROUTES].sort()).toEqual(
      [...NAV_ROUTES].sort(),
    );
    expect(MORE_ROUTES).toEqual([
      "coach",
      "stats",
      "tracks",
      "certificate",
      "classes",
      "settings",
    ]);
  });

  it("garde au plus 6 pages visibles dans la barre latérale", () => {
    expect(NAV_ROUTES.length - EXTRA_ROUTES.length).toBeLessThanOrEqual(6);
  });

  it("met en avant la page qui mène aux pages hors menu", () => {
    expect(navRouteOf("review")).toBe("stats");
    expect(navRouteOf("profile")).toBe("settings");
    expect(navRouteOf("coachSession")).toBe("coach");
    expect(navRouteOf("lessons")).toBe("lessons");
    expect(navRouteOf("signIn")).toBe("settings");
    expect(navRouteOf("terms")).toBeNull();
    // Pro a son bouton dans la barre du haut, hors des menus.
    expect(navRouteOf("pro")).toBeNull();
  });
});
