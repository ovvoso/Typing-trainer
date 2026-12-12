import { describe, expect, it } from "vitest";
import { enWords, frWords, frWordsAccents } from "./words";
import {
  createWeightedPicker,
  generateWords,
  lessonWordPool,
  stripAccents,
} from "./generate";

const frPlain = new Set(frWords.map(stripAccents));

describe("generateWords", () => {
  it("génère exactement le nombre de mots demandé", () => {
    expect(generateWords(50)).toHaveLength(50);
    expect(generateWords(0)).toEqual([]);
  });

  it("n'utilise que les mots de la langue choisie", () => {
    const fr = frPlain;
    const en = new Set(enWords);

    expect(generateWords(200, { lang: "fr" }).every((w) => fr.has(w))).toBe(
      true,
    );
    expect(generateWords(200, { lang: "en" }).every((w) => en.has(w))).toBe(
      true,
    );
  });

  it("ne répète jamais deux fois de suite le même mot", () => {
    const words = generateWords(500);
    for (let i = 1; i < words.length; i++) {
      expect(words[i]).not.toBe(words[i - 1]);
    }
  });

  it("limite les drills de leçon aux touches autorisées", () => {
    const words = generateWords(100, {
      lesson: { keys: "qsdf", newKeys: "df" },
    });

    expect(words).toHaveLength(100);
    for (const w of words) {
      expect(w).toMatch(/^[qsdf]{3,5}$/);
    }
  });

  it("met une partie des mots en majuscule dans une leçon Majuscules", () => {
    const words = generateWords(200, {
      lesson: { keys: "qsdfghjklm", newKeys: "", words: true, capitals: true },
      accents: true,
    });
    const capitalized = words.filter((w) => /^[A-ZÀ-Ý]/.test(w)).length;
    expect(capitalized).toBeGreaterThan(40);
    expect(capitalized).toBeLessThan(160);
  });

  it("commence par une majuscule et finit par une ponctuation", () => {
    for (let run = 0; run < 20; run++) {
      const text = generateWords(30, { punctuation: true }).join(" ");
      expect(text.charAt(0)).toBe(text.charAt(0).toUpperCase());
      expect(text).toMatch(/[.?!]$/);
    }
  });
});

describe("mode touches faibles", () => {
  it("tire plus souvent les mots contenant les touches ciblées", () => {
    const share = (words: string[]) =>
      words.filter((w) => w.includes("b")).length / words.length;

    const normal = generateWords(3000, { lang: "fr" });
    const focused = generateWords(3000, { lang: "fr", focus: { b: 1 } });

    expect(share(focused)).toBeGreaterThan(share(normal) * 2);
  });

  it("respecte les poids : un mot ciblé pèse 5 fois plus", () => {
    const pick = createWeightedPicker(["ab", "cd"], { a: 1 });
    let ab = 0;
    for (let i = 0; i < 6000; i++) if (pick() === "ab") ab++;
    // Attendu : 5 / 6 ≈ 0,83.
    expect(ab / 6000).toBeGreaterThan(0.78);
    expect(ab / 6000).toBeLessThan(0.88);
  });

  it("se comporte normalement sans touche ciblée", () => {
    const fr = frPlain;
    const words = generateWords(100, { lang: "fr", focus: {} });
    expect(words.every((w) => fr.has(w))).toBe(true);
  });
});

describe("français accentué", () => {
  const ACCENTED = /[^\x20-\x7e]/;

  it("écrit les mots correctement quand l'option accents est active", () => {
    const allowed = new Set([...frWords, ...frWordsAccents]);
    const words = generateWords(2000, { lang: "fr", accents: true });

    expect(words.every((w) => allowed.has(w))).toBe(true);
    expect(words.some((w) => ACCENTED.test(w))).toBe(true);
  });

  it("retire tous les diacritiques sans l'option", () => {
    const words = generateWords(2000, { lang: "fr", accents: false });
    expect(words.some((w) => ACCENTED.test(w))).toBe(false);
  });

  it("stripAccents gère accents, cédilles, trémas et ligatures", () => {
    expect(stripAccents("été")).toBe("ete");
    expect(stripAccents("fenêtre")).toBe("fenetre");
    expect(stripAccents("garçon")).toBe("garcon");
    expect(stripAccents("naïf")).toBe("naif");
    expect(stripAccents("cœur")).toBe("coeur");
    expect(stripAccents("Œuvre")).toBe("OEuvre");
  });

  it("stocke les mots en NFC, la forme produite par le clavier", () => {
    for (const w of [...frWords, ...frWordsAccents]) {
      expect(w).toBe(w.normalize("NFC"));
    }
  });

  it("n'a plus de mots français mal orthographiés connus", () => {
    for (const wrong of ["etre", "tres", "ete", "ecole", "fenetre", "reve"]) {
      expect(frWords).not.toContain(wrong);
    }
  });
});

describe("leçons en anglais", () => {
  it("tire des mots anglais écrits avec les touches de la leçon", () => {
    const keys = "abcdefghijklmnopqrstuvwxyz";
    const words = generateWords(30, {
      lang: "en",
      lesson: { keys, newKeys: "", words: true },
    });
    const english = new Set(lessonWordPool(keys, "en"));
    expect(words.every((w) => english.has(w))).toBe(true);
    expect(lessonWordPool(keys, "en")).not.toEqual(lessonWordPool(keys));
  });
});
