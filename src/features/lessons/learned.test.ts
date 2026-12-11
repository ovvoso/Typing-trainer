import { describe, expect, it } from "vitest";
import { learnedKeys, learnedPool, usesOnly } from "./learned";

const done = { passed: true, bestWpm: 20, bestAcc: 98, stars: 2 };

describe("touches apprises", () => {
  it("n'impose rien tant qu'aucune leçon n'est validée", () => {
    expect(learnedKeys({}, "azerty")).toBeNull();
    expect(usesOnly("Noël", null, true)).toBe(true);
  });

  it("réunit les touches des leçons validées", () => {
    const keys = learnedKeys({ l1: done, "home-gh": done }, "azerty");
    expect(
      Array.from(keys ?? "")
        .sort()
        .join(""),
    ).toBe("fghj");
  });

  it("refuse accents et majuscules pas encore appris", () => {
    const keys = "abcdefghijklmnopqrstuvwxyz";
    expect(usesOnly("noel", keys, false)).toBe(true);
    expect(usesOnly("noël", keys, false)).toBe(false);
    expect(usesOnly("Paris", keys, false)).toBe(false);
    expect(usesOnly("Paris", keys, true)).toBe(true);
  });

  it("propose des groupes de lettres quand les mots manquent", () => {
    const { pool } = learnedPool({ l1: done }, "azerty");
    expect(pool.length).toBeGreaterThan(0);
    for (const word of pool) expect(/^[fj]+$/.test(word)).toBe(true);
  });
});
