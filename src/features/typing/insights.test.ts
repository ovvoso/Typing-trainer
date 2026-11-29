import { describe, expect, it } from "vitest";
import type { Sample } from "./engine";
import { consistency, missedKeys } from "./insights";

/** Mesures à partir des caractères tapés chaque seconde. */
function samplesFrom(perSecond: number[]): Sample[] {
  let typed = 0;
  return perSecond.map((chars, i) => {
    typed += chars;
    return {
      second: i + 1,
      elapsedMs: (i + 1) * 1000,
      typed,
      wpm: 0,
      raw: 0,
      errors: 0,
    };
  });
}

describe("régularité", () => {
  it("vaut 100 % pour un rythme parfaitement constant", () => {
    expect(consistency(samplesFrom([5, 5, 5, 5]))).toBe(100);
  });

  it("baisse quand le rythme varie", () => {
    const steady = consistency(samplesFrom([5, 6, 5, 6]));
    const bumpy = consistency(samplesFrom([2, 9, 1, 8]));
    expect(steady).not.toBeNull();
    expect(bumpy).not.toBeNull();
    expect(steady ?? 0).toBeGreaterThan(bumpy ?? 100);
    expect(steady).toBe(91);
  });

  it("reste entre 0 et 100 %", () => {
    expect(consistency(samplesFrom([0, 20, 0, 0, 0]))).toBe(0);
  });

  it("ignore une dernière mesure trop courte et les parties trop brèves", () => {
    const samples = [
      ...samplesFrom([5, 5]),
      {
        second: 2,
        elapsedMs: 2200,
        typed: 30,
        wpm: 0,
        raw: 0,
        errors: 0,
      },
    ];
    expect(consistency(samples)).toBe(100);
    expect(consistency(samplesFrom([5]))).toBeNull();
  });
});

describe("touches ratées", () => {
  it("classe les touches par nombre d'erreurs", () => {
    expect(
      missedKeys({
        a: { attempts: 10, errors: 1 },
        e: { attempts: 10, errors: 4 },
        r: { attempts: 10, errors: 2 },
        t: { attempts: 10, errors: 0 },
        s: { attempts: 10, errors: 2 },
      }),
    ).toEqual([
      { key: "e", errors: 4 },
      { key: "r", errors: 2 },
      { key: "s", errors: 2 },
    ]);
  });

  it("ne renvoie rien sans erreur", () => {
    expect(missedKeys({ a: { attempts: 3, errors: 0 } })).toEqual([]);
  });
});
