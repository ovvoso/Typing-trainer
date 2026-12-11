import { describe, expect, it } from "vitest";
import {
  markMastered,
  MAX_WORDS,
  mergeMissedWords,
  recordMissedWords,
  wordsToReview,
  type MissedWordsState,
} from "./missedWords";

const EMPTY: MissedWordsState = { devices: {}, mastered: {}, clearedAt: 0 };

describe("mots ratés", () => {
  it("compte les mots ratés, les plus ratés d'abord", () => {
    let state = recordMissedWords(EMPTY, ["clavier", "écrire"], 1);
    state = recordMissedWords(state, ["écrire"], 2);
    expect(wordsToReview(state)).toEqual([
      { word: "écrire", misses: 2, last: 2 },
      { word: "clavier", misses: 1, last: 1 },
    ]);
  });

  it("un mot réussi en révision sort de la liste, jusqu'à la prochaine erreur", () => {
    let state = recordMissedWords(EMPTY, ["clavier", "écrire"], 1);
    state = markMastered(state, ["clavier"], 2);
    expect(wordsToReview(state).map((w) => w.word)).toEqual(["écrire"]);
    state = recordMissedWords(state, ["clavier"], 3);
    expect(wordsToReview(state).map((w) => w.word)).toContain("clavier");
  });

  it("garde les mots les plus récents", () => {
    const words = Array.from(
      { length: MAX_WORDS + 10 },
      (_, i) => `m${String(i)}`,
    );
    let state = EMPTY;
    words.forEach((word, i) => {
      state = recordMissedWords(state, [word], i + 1);
    });
    const kept = wordsToReview(state, 1000).map((w) => w.word);
    expect(kept).toHaveLength(MAX_WORDS);
    expect(kept).not.toContain("m0");
  });

  it("fusionne deux appareils sans compter deux fois", () => {
    const a: MissedWordsState = {
      devices: {
        d1: { since: 0, updatedAt: 5, words: { chat: { misses: 2, last: 5 } } },
      },
      mastered: { lune: 3 },
      clearedAt: 0,
    };
    const b: MissedWordsState = {
      devices: {
        d1: { since: 0, updatedAt: 4, words: { chat: { misses: 1, last: 4 } } },
        d2: { since: 0, updatedAt: 6, words: { chat: { misses: 1, last: 6 } } },
      },
      mastered: { lune: 7 },
      clearedAt: 0,
    };
    const merged = mergeMissedWords(a, b);
    expect(merged).toEqual(mergeMissedWords(b, a));
    expect(wordsToReview(merged)).toEqual([
      { word: "chat", misses: 3, last: 6 },
    ]);
    expect(merged.mastered.lune).toBe(7);
  });
});
