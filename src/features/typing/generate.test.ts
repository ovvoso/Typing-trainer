import { describe, expect, it } from "vitest";
import { enWords, frWords } from "./words";
import { createWeightedPicker, generateWords } from "./generate";

describe("generateWords", () => {
  it("génère exactement le nombre de mots demandé", () => {
    expect(generateWords(50)).toHaveLength(50);
    expect(generateWords(0)).toEqual([]);
  });

  it("n'utilise que les mots de la langue choisie", () => {
    const fr = new Set(frWords);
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
    const fr = new Set(frWords);
    const words = generateWords(100, { lang: "fr", focus: {} });
    expect(words.every((w) => fr.has(w))).toBe(true);
  });
});
