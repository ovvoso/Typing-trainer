import { beforeEach, describe, expect, it } from "vitest";
import { storedThemeId } from "./useTheme";

describe("thème enregistré", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("part du thème clair par défaut", () => {
    expect(storedThemeId()).toBe("frappe-light");
  });

  it("remplace l'ancien thème sombre enregistré d'office", () => {
    localStorage.setItem("frappe.theme", "frappe");
    expect(storedThemeId()).toBe("frappe-light");
  });

  it("garde un autre thème déjà choisi", () => {
    localStorage.setItem("frappe.theme", "dracula");
    expect(storedThemeId()).toBe("dracula");
  });

  it("respecte le choix fait dans les réglages, même sombre", () => {
    localStorage.setItem("frappe.theme", "dracula");
    localStorage.setItem("frappe.theme-choice", "frappe");
    expect(storedThemeId()).toBe("frappe");
  });
});
