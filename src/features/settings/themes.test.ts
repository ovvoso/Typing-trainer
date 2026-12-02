import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  DEFAULT_THEME_ID,
  findTheme,
  themes,
  infoInk,
  xpInk,
} from "./themes";

describe("findTheme", () => {
  it("retrouve un thème par son id", () => {
    expect(findTheme(DEFAULT_THEME_ID).id).toBe(DEFAULT_THEME_ID);
  });

  it("retombe sur le thème par défaut si l'id est inconnu", () => {
    expect(findTheme("inexistant").id).toBe(DEFAULT_THEME_ID);
  });
});

/** WCAG 2.2, niveau AA : 4,5:1 pour le texte courant. */
const AA = 4.5;

describe("contrastes des thèmes (WCAG AA)", () => {
  it("calcule le rapport de contraste", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1);
  });

  it.each(themes.map((t) => [t.name, t.colors, t.scheme] as const))(
    "%s : textes lisibles sur le fond et les cartes",
    (_name, c, scheme) => {
      for (const background of [c.bg, c.surface]) {
        expect(contrastRatio(c.text, background)).toBeGreaterThanOrEqual(AA);
        expect(contrastRatio(c.subtle, background)).toBeGreaterThanOrEqual(AA);
        expect(contrastRatio(c.error, background)).toBeGreaterThanOrEqual(AA);
        expect(contrastRatio(xpInk(scheme), background)).toBeGreaterThanOrEqual(
          AA,
        );
        expect(
          contrastRatio(infoInk(scheme), background),
        ).toBeGreaterThanOrEqual(AA);
        // Accent en texte sur son propre fond pâle (boutons enfoncés, puces).
        expect(contrastRatio(c.accentInk, background)).toBeGreaterThanOrEqual(
          AA,
        );
      }
      expect(contrastRatio(c.accentInk, c.bg)).toBeGreaterThanOrEqual(AA);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(AA);
    },
  );
});
