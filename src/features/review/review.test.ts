import { describe, expect, it } from "vitest";
import type { Heatmap } from "../keyboard/heatmap";
import {
  targetedText,
  findWeakKeys,
  MIN_ATTEMPTS,
  REVIEW_KEYS,
  REVIEW_WORDS,
  reviewReport,
  reviewText,
} from "./review";

/** Générateur déterministe pour des tests reproductibles. */
function seeded(seed = 1): () => number {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return (a - 1) / 2147483646;
  };
}

const stat = (attempts: number, errors: number) => ({ attempts, errors });

describe("findWeakKeys", () => {
  it("garde les touches nettement au-dessus de la moyenne", () => {
    const heatmap: Heatmap = {
      a: stat(200, 4),
      e: stat(300, 6),
      s: stat(150, 3),
      é: stat(40, 10),
      p: stat(60, 9),
      " ": stat(400, 80), // l'espace ne compte pas comme touche à réviser
    };
    expect(findWeakKeys(heatmap).map((k) => k.key)).toEqual(["é", "p"]);
    const [first] = findWeakKeys(heatmap);
    expect(first?.rate).toBe(0.25);
  });

  it("ignore les touches trop peu tapées et lisse les petits échantillons", () => {
    const heatmap: Heatmap = {
      a: stat(500, 10),
      z: stat(MIN_ATTEMPTS - 1, 5),
      // 1 erreur sur 8 : taux brut 12,5 %, mais trop peu d'essais pour
      // dépasser une touche ratée 20 fois sur 100.
      k: stat(MIN_ATTEMPTS, 1),
      m: stat(100, 20),
    };
    expect(findWeakKeys(heatmap).map((k) => k.key)).toEqual(["m", "k"]);
  });

  it("ne signale rien chez un dactylo régulier", () => {
    const heatmap: Heatmap = {
      a: stat(500, 5),
      e: stat(500, 6),
      s: stat(500, 4),
    };
    expect(findWeakKeys(heatmap)).toEqual([]);
    expect(findWeakKeys({})).toEqual([]);
  });

  it(`travaille au plus ${String(REVIEW_KEYS)} touches`, () => {
    const heatmap: Heatmap = { a: stat(2000, 0) };
    for (const key of "bcdefgh") heatmap[key] = stat(50, 15);
    expect(findWeakKeys(heatmap)).toHaveLength(REVIEW_KEYS);
  });
});

describe("reviewText", () => {
  const weak = findWeakKeys({
    a: stat(500, 5),
    é: stat(50, 15),
    p: stat(50, 10),
  });
  const pool = ["été", "pré", "papa", "mur", "lit", "épée", "pomme", "chat"];

  it("commence par l'échauffement, puis des mots qui contiennent les touches", () => {
    const words = reviewText(weak, pool, seeded());
    const drills = words.slice(0, 4);
    expect(drills.filter((w) => w.split("é").length - 1 === 2)).toHaveLength(2);
    expect(drills.filter((w) => w.split("p").length - 1 === 2)).toHaveLength(2);
    const rest = words.slice(4);
    expect(rest).toHaveLength(REVIEW_WORDS);
    for (const word of rest) expect(/[ép]/.test(word)).toBe(true);
    for (let i = 1; i < rest.length; i++) expect(rest[i]).not.toBe(rest[i - 1]);
  });

  it("continue l'échauffement quand le dictionnaire n'a pas de mots", () => {
    const digits = findWeakKeys({ a: stat(500, 5), "7": stat(50, 20) });
    const words = reviewText(digits, pool, seeded());
    expect(words).toHaveLength(2 + REVIEW_WORDS);
    for (const word of words) expect(word).toContain("7");
  });

  it("ne produit rien sans touche fragile", () => {
    expect(reviewText([], pool)).toEqual([]);
  });
});

describe("reviewReport", () => {
  it("compare chaque touche avant et pendant la séance", () => {
    const weak = findWeakKeys({
      a: stat(500, 5),
      é: stat(50, 15),
      p: stat(50, 10),
    });
    const report = reviewReport(weak, { é: stat(20, 0), p: stat(10, 3) });
    expect(report).toEqual([
      { key: "é", before: 0.3, now: 0, mastered: true },
      { key: "p", before: 0.2, now: 0.3, mastered: false },
    ]);
    expect(reviewReport(weak, {})[0]).toMatchObject({
      now: null,
      mastered: false,
    });
  });
});

describe("révision ciblée", () => {
  it("tape chaque mot raté deux fois, sans doublon à la suite", () => {
    let seed = 1;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const words = targetedText(["clavier", "écrire", "frappe"], [], [], random);
    expect(words).toHaveLength(6);
    expect(words.filter((w) => w === "clavier")).toHaveLength(2);
    for (let i = 1; i < words.length; i++) {
      expect(words[i]).not.toBe(words[i - 1]);
    }
  });

  it("ajoute des mots des touches fragiles", () => {
    const weak = [{ key: "é", rate: 0.3, score: 0.3, attempts: 20 }];
    const pool = [
      "lune",
      ...Array.from({ length: 12 }, (_, i) => `é${"abcdefghijkl".charAt(i)}`),
    ];
    let n = 0;
    const words = targetedText(["chat"], weak, pool, () => (n++ * 0.37) % 1);
    expect(words.filter((w) => w === "chat")).toHaveLength(2);
    expect(words.filter((w) => w.startsWith("é")).length).toBeGreaterThan(0);
    expect(words).not.toContain("lune");
  });
});
