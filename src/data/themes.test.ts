import { describe, expect, it } from "vitest";
import { DEFAULT_THEME_ID, findTheme } from "./themes";

describe("findTheme", () => {
  it("retrouve un thème par son id", () => {
    expect(findTheme(DEFAULT_THEME_ID).id).toBe(DEFAULT_THEME_ID);
  });

  it("retombe sur le thème par défaut si l'id est inconnu", () => {
    expect(findTheme("inexistant").id).toBe(DEFAULT_THEME_ID);
  });
});
