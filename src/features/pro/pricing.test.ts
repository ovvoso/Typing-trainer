import { describe, expect, it } from "vitest";
import {
  COUNTRIES,
  countryName,
  countryOf,
  formatPrice,
  guessCountry,
  PRICES,
  yearlySaving,
} from "./pricing";

/** Espaces insécables de Intl remplacées, pour comparer. */
const plain = (text: string) => text.replace(/\s/g, " ");

describe("prix par pays", () => {
  it("chaque pays a une devise avec ses trois prix", () => {
    for (const country of COUNTRIES) {
      const prices = PRICES[country.currency];
      expect(prices.monthly).toBeGreaterThan(0);
      expect(prices.yearly).toBeLessThan(prices.monthly * 12);
      expect(prices.certificate).toBeLessThan(prices.monthly);
    }
  });

  it("affiche les montants dans la devise du pays", () => {
    expect(plain(formatPrice(15000, "XOF"))).toBe("15 000 FCFA");
    expect(plain(formatPrice(2000, "XAF"))).toBe("2 000 FCFA");
    expect(plain(formatPrice(30000, "GNF"))).toBe("30 000 GNF");
    expect(plain(formatPrice(230, "EUR"))).toBe("2,30 €");
  });

  it("affiche prix et pays en anglais", () => {
    expect(formatPrice(15000, "XOF", "en")).toBe("15,000 FCFA");
    expect(formatPrice(230, "EUR", "en")).toBe("€2.30");
    expect(countryName(countryOf("SN"))).toBe("Sénégal");
    expect(countryName(countryOf("SN"), "en")).toBe("Senegal");
    expect(countryName(countryOf("ZZ"), "en")).toBe("Other country (euro)");
  });

  it("calcule l'économie de l'offre annuelle", () => {
    expect(yearlySaving("XOF")).toBe(38);
  });

  it("devine le pays par la langue, puis le fuseau horaire", () => {
    expect(guessCountry(["fr-GN", "fr"], "Africa/Dakar")).toBe("GN");
    expect(guessCountry(["fr"], "Africa/Abidjan")).toBe("CI");
    expect(guessCountry(["en-US"], "America/New_York")).toBe("SN");
  });

  it("un code inconnu donne le pays par défaut", () => {
    expect(countryOf("XX").code).toBe("SN");
    expect(countryOf("GN").currency).toBe("GNF");
  });
});
