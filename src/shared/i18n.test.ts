import { describe, expect, it } from "vitest";
import { browserLocale, localeStore } from "./i18n";

describe("langue de l'interface", () => {
  it("suit la première langue connue du navigateur", () => {
    expect(browserLocale(["en-GB", "fr"])).toBe("en");
    expect(browserLocale(["wo-SN", "fr-SN"])).toBe("fr");
    expect(browserLocale(["de-DE"])).toBe("fr");
    expect(browserLocale([])).toBe("fr");
  });

  it("garde le choix et met à jour la langue de la page", () => {
    localeStore.set("en");
    expect(localeStore.get()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("frappe.locale")).toBe("en");
    localeStore.set("fr");
  });
});
