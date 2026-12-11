import { describe, expect, it } from "vitest";
import { dayKey } from "../../shared/day";
import type { DailyState } from "../goals/daily";
import type { Heatmap } from "../keyboard/heatmap";
import { AZERTY } from "../keyboard/layout";
import { NO_HABITS, recordKey } from "../typing/habits";
import {
  buildReport,
  classifyConfusion,
  MIN_SESSIONS,
  quickTip,
} from "./analysis";
import {
  coachTotals,
  mergeCoach,
  recordCoach,
  type CoachState,
  type Session,
} from "./journal";
import { dailyPlan, roundWon } from "./plan";

const NOW = Date.UTC(2026, 11, 11, 12);

function session(over: Partial<Session> = {}): Session {
  return {
    at: NOW,
    kind: "lesson",
    wpm: 30,
    acc: 95,
    ms: 30_000,
    chars: 150,
    errors: 6,
    backspaces: 5,
    pauses: 0,
    first: 30,
    last: 30,
    steady: 80,
    ...over,
  };
}

const EMPTY: CoachState = { devices: {}, clearedAt: 0 };

function daily(days: number): DailyState {
  const entries: DailyState["days"] = {};
  for (let i = 0; i < days; i++) {
    entries[dayKey(NOW - i * 86_400_000)] = { ms: { d: 600_000 }, met: true };
  }
  return { goalMinutes: 10, goalUpdatedAt: 0, days: entries };
}

describe("journal du coach", () => {
  it("cumule les habitudes et les parties, tous appareils", () => {
    const habits = recordKey(
      recordKey(NO_HABITS, "a", "a", "a", 0),
      "e",
      "r",
      "e",
      100,
    );
    const one = recordCoach(EMPTY, habits, session(), NOW);
    const two = recordCoach(one, habits, session({ at: NOW + 1 }), NOW + 1);
    const totals = coachTotals(two);
    expect(totals.confusions).toEqual({ er: 2 });
    expect(totals.sessions).toHaveLength(2);
  });

  it("fusionne en gardant la version la plus récente de chaque appareil", () => {
    const a = recordCoach(EMPTY, NO_HABITS, session(), NOW);
    const b = recordCoach(a, NO_HABITS, session(), NOW + 5);
    expect(mergeCoach(a, b)).toEqual(b);
    expect(mergeCoach(b, a)).toEqual(b);
    expect(mergeCoach(b, b)).toEqual(b);
  });
});

describe("classifyConfusion", () => {
  it("reconnaît accents, majuscules, voisines, même doigt et miroir", () => {
    expect(classifyConfusion("é", "e", AZERTY).kind).toBe("accent");
    expect(classifyConfusion("A", "a", AZERTY).kind).toBe("capital");
    expect(classifyConfusion("e", "r", AZERTY).kind).toBe("neighbor");
    expect(classifyConfusion("e", "c", AZERTY).kind).toBe("sameFinger");
    expect(classifyConfusion("f", "j", AZERTY).kind).toBe("mirror");
  });
});

describe("buildReport", () => {
  const heatmap: Heatmap = {
    a: { attempts: 200, errors: 4 },
    e: { attempts: 200, errors: 20 },
    r: { attempts: 100, errors: 2 },
    s: { attempts: 100, errors: 2 },
    i: { attempts: 100, errors: 2 },
    k: { attempts: 100, errors: 2 },
  };

  it("attend quelques parties avant le premier bilan", () => {
    const report = buildReport({
      totals: coachTotals(EMPTY),
      heatmap,
      daily: daily(0),
      layout: AZERTY,
      now: NOW,
    });
    expect(report.ready).toBe(false);
    expect(report.missing).toBe(MIN_SESSIONS);
  });

  it("note de nombreux aspects, du plus faible au plus fort", () => {
    let state = EMPTY;
    for (let i = 0; i < 8; i++) {
      const habits = recordKey(
        recordKey(NO_HABITS, "e", "r", "e", 0),
        "e",
        "r",
        "e",
        100,
      );
      state = recordCoach(
        state,
        habits,
        session({ at: NOW - i, wpm: 20 + i, pauses: 2, last: 24 }),
        NOW - i,
      );
    }
    const report = buildReport({
      totals: coachTotals(state),
      heatmap,
      daily: daily(5),
      layout: AZERTY,
      now: NOW,
    });
    expect(report.ready).toBe(true);
    const ids = report.aspects.map((a) => a.id);
    for (const id of [
      "accuracy",
      "speed",
      "rhythm",
      "endurance",
      "fingers",
      "confusions",
      "corrections",
      "focus",
      "habit",
      "progress",
    ]) {
      expect(ids).toContain(id);
    }
    const scores = report.aspects.map((a) => a.score);
    expect([...scores].sort((x, y) => x - y)).toEqual(scores);
    expect(report.form).toBeGreaterThan(0);
    expect(report.confusions[0]).toMatchObject({
      expected: "e",
      typed: "r",
      kind: "neighbor",
    });
  });
});

describe("quickTip", () => {
  it("fête un record", () => {
    const tip = quickTip({
      session: session({ wpm: 50 }),
      confusions: {},
      previous: [session(), session(), session()],
      layout: AZERTY,
    });
    expect(tip.tone).toBe("bravo");
    expect(tip.text.fr).toContain("50");
    expect(tip.text.en).toContain("50");
  });

  it("explique la confusion la plus fréquente de la partie", () => {
    const tip = quickTip({
      session: session({ wpm: 10 }),
      confusions: { er: 3, ab: 1 },
      previous: [],
      layout: AZERTY,
    });
    expect(tip.keys).toEqual({ expected: "e", typed: "r" });
    expect(tip.text.fr).toContain("voisine");
    expect(tip.text.en).toContain("next to");
  });
});

describe("dailyPlan", () => {
  const pool = ["le", "vert", "mer", "rire", "terre", "erreur", "arbre", "dé"];
  const random = () => 0.42;

  it("prépare échauffement, duel, mots piégés et sprint", () => {
    const report = {
      ready: true,
      missing: 0,
      form: 60,
      headline: { fr: "", en: "" },
      aspects: [],
      confusions: [
        {
          expected: "e",
          typed: "r",
          count: 4,
          kind: "neighbor" as const,
          finger: null,
          advice: { fr: "", en: "" },
        },
      ],
      fingers: [],
      slowKeys: [],
      recentWpm: 30,
    };
    const rounds = dailyPlan(report, pool, ["Paris"], random);
    expect(rounds.map((r) => r.id)).toEqual([
      "warmup",
      "duel",
      "traps",
      "sprint",
    ]);
    expect(rounds[2]?.words).toEqual(["Paris", "Paris"]);
    expect(rounds[3]?.target).toEqual({ wpm: 33, acc: 90 });
    for (const word of rounds[1]?.words ?? []) {
      expect(/[er]/.test(word)).toBe(true);
    }
  });

  it("gagne la manche quand chaque objectif est atteint", () => {
    expect(roundWon({ target: { wpm: 30, acc: 90 } }, 31, 92)).toBe(true);
    expect(roundWon({ target: { wpm: 30, acc: 90 } }, 31, 85)).toBe(false);
    expect(roundWon({ target: { acc: 95 } }, 5, 96)).toBe(true);
  });
});
