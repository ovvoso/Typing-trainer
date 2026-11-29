import { beforeEach, describe, expect, it } from "vitest";
import {
  addPractice,
  dayKey,
  DAYS_KEPT,
  DEFAULT_GOAL,
  loadDaily,
  setGoal,
  summarize,
  type DailyState,
} from "./daily";

const MINUTE = 60_000;

/** Midi, heure locale, pour éviter les surprises autour de minuit. */
function noon(year: number, month: number, day: number): number {
  return new Date(year, month - 1, day, 12).getTime();
}

const empty = (): DailyState => ({ goalMinutes: DEFAULT_GOAL, days: {} });

beforeEach(() => {
  localStorage.clear();
});

describe("dayKey", () => {
  it("utilise la date locale", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe("2026-01-05");
    expect(dayKey(new Date(2026, 11, 31, 0, 1).getTime())).toBe("2026-12-31");
  });
});

describe("addPractice", () => {
  it("cumule le temps de la journée et marque l'objectif atteint", () => {
    const now = noon(2026, 3, 10);
    let state = addPractice(empty(), 4 * MINUTE, now);
    expect(summarize(state, now)).toMatchObject({
      todayMs: 4 * MINUTE,
      metToday: false,
      streak: 0,
    });
    state = addPractice(state, 6 * MINUTE, now);
    const summary = summarize(state, now);
    expect(summary.metToday).toBe(true);
    expect(summary.ratio).toBe(1);
    expect(summary.streak).toBe(1);
  });

  it("ignore les durées nulles ou invalides", () => {
    const state = empty();
    expect(addPractice(state, 0, noon(2026, 3, 10))).toBe(state);
    expect(addPractice(state, Number.NaN, noon(2026, 3, 10))).toBe(state);
  });

  it("sauvegarde dans le stockage", () => {
    const now = noon(2026, 3, 10);
    addPractice(empty(), 2 * MINUTE, now);
    expect(summarize(loadDaily(), now).todayMs).toBe(2 * MINUTE);
  });

  it(`ne garde que ${DAYS_KEPT} jours`, () => {
    let state = empty();
    const start = noon(2025, 1, 1);
    for (let i = 0; i <= DAYS_KEPT; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      state = addPractice(state, MINUTE, d.getTime());
    }
    expect(Object.keys(state.days)).toHaveLength(DAYS_KEPT);
    expect(state.days["2025-01-01"]).toBeUndefined();
  });
});

describe("série", () => {
  const met = { ms: 10 * MINUTE, met: true };

  it("compte les jours consécutifs jusqu'à aujourd'hui", () => {
    const state: DailyState = {
      goalMinutes: 10,
      days: { "2026-03-08": met, "2026-03-09": met, "2026-03-10": met },
    };
    expect(summarize(state, noon(2026, 3, 10)).streak).toBe(3);
  });

  it("reste en cours tant que la journée n'est pas finie", () => {
    const state: DailyState = {
      goalMinutes: 10,
      days: { "2026-03-08": met, "2026-03-09": met },
    };
    expect(summarize(state, noon(2026, 3, 10)).streak).toBe(2);
  });

  it("est cassée par un jour manqué", () => {
    const state: DailyState = {
      goalMinutes: 10,
      days: {
        "2026-03-07": met,
        "2026-03-08": { ms: MINUTE, met: false },
        "2026-03-09": met,
      },
    };
    expect(summarize(state, noon(2026, 3, 11)).streak).toBe(0);
    expect(summarize(state, noon(2026, 3, 10)).streak).toBe(1);
  });

  it("traverse les changements de mois et d'année", () => {
    const state: DailyState = {
      goalMinutes: 10,
      days: { "2025-12-31": met, "2026-01-01": met },
    };
    expect(summarize(state, noon(2026, 1, 1)).streak).toBe(2);
  });
});

describe("setGoal", () => {
  it("réévalue la journée en cours sans toucher aux jours passés", () => {
    const now = noon(2026, 3, 10);
    let state = addPractice(empty(), 6 * MINUTE, now);
    expect(summarize(state, now).metToday).toBe(false);
    state = setGoal(state, 5, now);
    expect(summarize(state, now).metToday).toBe(true);
    // Un objectif plus élevé ne retire pas une journée déjà validée.
    state = setGoal(state, 30, now);
    expect(summarize(state, now).metToday).toBe(true);
    expect(loadDaily().goalMinutes).toBe(30);
  });
});

describe("chargement", () => {
  it("ignore les jours abîmés et un objectif inconnu", () => {
    localStorage.setItem(
      "frappe.daily",
      JSON.stringify({
        version: 1,
        data: {
          goalMinutes: 7,
          days: {
            "2026-03-10": { ms: 1000, met: false },
            "2026-03-11": { ms: "x", met: true },
            hier: { ms: 1, met: true },
          },
        },
      }),
    );
    const state = loadDaily();
    expect(state.goalMinutes).toBe(DEFAULT_GOAL);
    expect(Object.keys(state.days)).toEqual(["2026-03-10"]);
  });
});
