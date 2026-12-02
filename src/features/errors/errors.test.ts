import { describe, expect, it } from "vitest";
import { isChunkLoadError, toError } from "./errors";

describe("erreurs d'affichage", () => {
  it("reconnaît un morceau de l'app impossible à télécharger", () => {
    for (const message of [
      "Failed to fetch dynamically imported module: https://frappe/assets/a.js",
      "error loading dynamically imported module",
      "Importing a module script failed.",
    ]) {
      expect(isChunkLoadError(new Error(message))).toBe(true);
    }
    expect(isChunkLoadError(new Error("x is undefined"))).toBe(false);
  });

  it("transforme toute valeur levée en Error", () => {
    const error = new TypeError("oups");
    expect(toError(error)).toBe(error);
    expect(toError("texte").message).toBe("texte");
  });
});
