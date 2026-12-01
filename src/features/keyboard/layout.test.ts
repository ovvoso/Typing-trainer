import { describe, expect, it } from "vitest";
import { frWords, frWordsAccents } from "../typing/words";
import { AZERTY, shiftSide, strokeFor } from "./layout";

describe("disposition AZERTY", () => {
  it("donne la touche et le doigt d'une lettre", () => {
    expect(strokeFor("f")).toMatchObject({
      key: { id: "f", finger: "left-index" },
      shift: false,
    });
    expect(strokeFor("j")?.key.finger).toBe("right-index");
    expect(strokeFor("a")?.key.finger).toBe("left-pinky");
    expect(strokeFor(" ")?.key.finger).toBe("thumb");
  });

  it("indique Maj pour les majuscules et les chiffres", () => {
    expect(strokeFor("A")).toMatchObject({ key: { id: "a" }, shift: true });
    expect(strokeFor("1")).toMatchObject({ key: { id: "&" }, shift: true });
    expect(strokeFor(".")).toMatchObject({ key: { id: ";" }, shift: true });
    expect(strokeFor("?")).toMatchObject({ key: { id: "," }, shift: true });
  });

  it("donne les touches accentuées directes", () => {
    expect(strokeFor("é")).toMatchObject({ key: { id: "é" }, shift: false });
    expect(strokeFor("è")?.key.finger).toBe("right-index");
    expect(strokeFor("ç")?.key.finger).toBe("right-ring");
    expect(strokeFor("à")?.key.finger).toBe("right-pinky");
    expect(strokeFor("ù")?.key.finger).toBe("right-pinky");
  });

  it("indique AltGr pour @, # et les accolades", () => {
    expect(strokeFor("@")).toMatchObject({
      key: { id: "à" },
      shift: false,
      altGr: true,
    });
    expect(strokeFor("{")?.key.id).toBe("'");
    expect(strokeFor("}")?.key.id).toBe("=");
    expect(strokeFor("#")?.altGr).toBe(true);
    expect(strokeFor("€")?.key.id).toBe("e");
  });

  it("passe par la touche morte pour ê, ô, ë, ï…", () => {
    expect(strokeFor("ê")).toMatchObject({
      key: { id: "e" },
      shift: false,
      dead: { key: { id: "^" }, shift: false },
    });
    expect(strokeFor("ï")).toMatchObject({
      key: { id: "i" },
      dead: { key: { id: "^" }, shift: true },
    });
  });

  it("permet de taper tous les caractères des listes de mots français", () => {
    const missing = new Set<string>();
    for (const word of [...frWords, ...frWordsAccents]) {
      for (const char of word) if (!strokeFor(char)) missing.add(char);
    }
    expect([...missing]).toEqual([]);
  });

  it("utilise la main opposée pour Maj", () => {
    expect(shiftSide("left-index")).toBe("droite");
    expect(shiftSide("right-pinky")).toBe("gauche");
  });

  it("a un identifiant unique par touche", () => {
    const ids = AZERTY.rows.flat().map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
