import { describe, expect, it } from "vitest";
import { DEFAULT_GOAL, type DailyState } from "../goals/daily";
import type { RewardsState } from "../rewards/rewards";
import { historyCsv, keyTable, monthlyStats, streakCalendar } from "./advanced";
import type { RunResult } from "./history";

const NOW = new Date(2026, 11, 11, 12).getTime();

function run(date: number, wpm: number): RunResult {
  return {
    id: `r${String(date)}`,
    date,
    mode: "time",
    amount: 30,
    wpm,
    raw: wpm + 2,
    accuracy: 97,
    chars: 120,
    errors: 3,
  };
}

const counters = (xp: number, plays: number) => ({
  xp,
  plays,
  lessons: 0,
  perfect: 0,
  accurate: 0,
  ms: 0,
});

describe("statistiques avancées", () => {
  it("résume les six derniers mois", () => {
    const daily: DailyState = {
      goalMinutes: DEFAULT_GOAL,
      goalUpdatedAt: 0,
      days: {
        "2026-12-01": { ms: { a: 300_000, b: 120_000 }, met: false },
        "2026-11-15": { ms: { a: 600_000 }, met: true },
        "2025-12-01": { ms: { a: 600_000 }, met: true },
      },
    };
    const rewards: RewardsState = {
      days: {
        "2026-12-01": { a: counters(30, 2), b: counters(10, 1) },
        "2026-11-15": { a: counters(20, 1) },
      },
    };
    const runs = [
      run(new Date(2026, 11, 1).getTime(), 30),
      run(new Date(2026, 11, 2).getTime(), 40),
    ];
    const months = monthlyStats(daily, rewards, runs, NOW);
    expect(months.map((m) => m.key)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(months[5]).toMatchObject({
      minutes: 7,
      xp: 40,
      plays: 3,
      avgWpm: 35,
      bestWpm: 40,
    });
    expect(months[4]).toMatchObject({ minutes: 10, xp: 20, avgWpm: null });
  });

  it("classe les touches de la moins précise à la plus précise", () => {
    const rows = keyTable({
      a: { attempts: 100, errors: 2 },
      é: { attempts: 20, errors: 5 },
      z: { attempts: 0, errors: 0 },
    });
    expect(rows.map((r) => [r.key, r.accuracy])).toEqual([
      ["é", 75],
      ["a", 98],
    ]);
  });

  it("dessine les semaines de la série", () => {
    const weeks = streakCalendar(
      {
        goalMinutes: DEFAULT_GOAL,
        goalUpdatedAt: 0,
        days: {
          "2026-12-09": { ms: {}, met: true },
          "2026-12-10": { ms: {}, met: false, frozen: true },
        },
      },
      NOW,
    );
    expect(weeks).toHaveLength(5);
    const last = weeks[4];
    expect(last?.monday).toBe("2026-12-07");
    expect(last?.days.map((d) => d.state)).toEqual([
      "missed",
      "missed",
      "met",
      "frozen",
      "missed",
      "future",
      "future",
    ]);
  });

  it("exporte l'historique en CSV", () => {
    const csv = historyCsv([run(Date.UTC(2026, 11, 1), 42)]);
    const [header, row] = csv.split("\n");
    expect(header).toContain("mots par minute");
    expect(row).toBe("2026-12-01T00:00:00.000Z;temps;30;42;44;97;120;3");
  });

  it("exporte en anglais avec des virgules", () => {
    const csv = historyCsv([run(Date.UTC(2026, 11, 1), 42)], "en");
    const [header, row] = csv.split("\n");
    expect(header).toContain("words per minute");
    expect(row).toBe("2026-12-01T00:00:00.000Z,time,30,42,44,97,120,3");
  });
});
