import { describe, expect, it } from "vitest";
import { frWords, frWordsAccents } from "../typing/words";
import {
  AZERTY,
  BEPO,
  pressLabel,
  QWERTY,
  shiftLabel,
  shiftSide,
  strokeFor,
} from "./layout";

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
    const dead = strokeFor("ï")?.dead;
    expect(dead && pressLabel(dead)).toBe("Maj + ^");
    expect(dead && pressLabel(dead, "en")).toBe("Shift + ^");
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
    expect(shiftLabel("left-index")).toBe("Maj droite");
    expect(shiftLabel("right-pinky", "en")).toBe("Left Shift");
  });

  it("a un identifiant unique par touche", () => {
    const ids = AZERTY.rows.flat().map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("dispositions BÉPO et QWERTY", () => {
  it("place les touches de repos sous les bons doigts", () => {
    expect(strokeFor("a", BEPO)?.key.finger).toBe("left-pinky");
    expect(strokeFor("t", BEPO)?.key.finger).toBe("right-index");
    expect(strokeFor("a", QWERTY)?.key.finger).toBe("left-pinky");
    expect(strokeFor(";", QWERTY)?.key.finger).toBe("right-pinky");
  });

  it("donne les accents directs du BÉPO et la touche morte ^", () => {
    expect(strokeFor("é", BEPO)?.key.id).toBe("é");
    expect(strokeFor("ê", BEPO)?.key.id).toBe("ê");
    expect(strokeFor("ô", BEPO)).toMatchObject({
      key: { id: "o" },
      dead: { key: { id: "^" }, shift: false },
    });
    expect(strokeFor("1", BEPO)).toMatchObject({
      key: { id: '"' },
      shift: true,
    });
    expect(strokeFor("?", BEPO)).toMatchObject({
      key: { id: "'" },
      shift: true,
    });
    expect(strokeFor("K", BEPO)).toMatchObject({
      key: { id: "k" },
      shift: true,
    });
    expect(strokeFor(";", BEPO)).toMatchObject({
      key: { id: "," },
      shift: true,
    });
  });

  it("passe par AltGr en BÉPO pour ù et le tréma", () => {
    expect(strokeFor("ù", BEPO)).toMatchObject({
      key: { id: "u" },
      altGr: true,
    });
    const trema = strokeFor("ï", BEPO);
    expect(trema).toMatchObject({ key: { id: "i" }, shift: false });
    expect(trema?.dead).toMatchObject({ key: { id: "i" }, altGr: true });
    expect(strokeFor("_", BEPO)?.altGr).toBe(true);
  });

  it("donne les accents du QWERTY international par touches mortes", () => {
    expect(strokeFor("é", QWERTY)).toMatchObject({
      key: { id: "e" },
      dead: { key: { id: "'" }, shift: false },
    });
    expect(strokeFor("à", QWERTY)?.dead?.key.id).toBe("`");
    expect(strokeFor("ç", QWERTY)?.dead?.key.id).toBe("'");
    expect(strokeFor("ê", QWERTY)?.dead).toMatchObject({
      key: { id: "6" },
      shift: true,
    });
    expect(strokeFor("ë", QWERTY)?.dead).toMatchObject({
      key: { id: "'" },
      shift: true,
    });
    // Le signe seul : touche morte puis espace.
    expect(strokeFor("'", QWERTY)).toMatchObject({
      key: { id: " " },
      dead: { key: { id: "'" } },
    });
    expect(strokeFor("?", QWERTY)).toMatchObject({
      key: { id: "/" },
      shift: true,
    });
  });

  it.each([
    ["BÉPO", BEPO],
    ["QWERTY", QWERTY],
  ])("permet de taper tous les mots français en %s", (_, layout) => {
    const missing = new Set<string>();
    for (const word of [...frWords, ...frWordsAccents]) {
      for (const char of word) if (!strokeFor(char, layout)) missing.add(char);
    }
    expect([...missing]).toEqual([]);
  });

  it("a un identifiant unique par touche", () => {
    for (const layout of [BEPO, QWERTY]) {
      const ids = layout.rows.flat().map((k) => k.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
