import { beforeEach, describe, expect, it } from "vitest";
import { deviceId } from "../../shared/id";
import { dayKey } from "../goals/daily";
import {
  levelFor,
  mergeRewards,
  playXp,
  questProgress,
  questsFor,
  recordRewards,
  rewardsStore,
  totalXp,
  type Play,
  type RewardsState,
} from "./rewards";

const NOON = new Date(2026, 11, 1, 12).getTime();
const empty = (): RewardsState => ({ days: {} });
const practice = (chars: number, accuracy = 90): Play => ({
  ms: 60_000,
  chars,
  accuracy,
});

beforeEach(() => {
  localStorage.clear();
});

describe("XP d'une partie", () => {
  it("récompense les leçons selon les étoiles", () => {
    const lesson = (passed: boolean, stars: number, firstPass = false) => ({
      ...practice(100),
      lesson: { passed, stars, firstPass, test: false },
    });
    expect(playXp(lesson(false, 0))).toBe(3);
    expect(playXp(lesson(true, 1))).toBe(15);
    expect(playXp(lesson(true, 3))).toBe(25);
    expect(playXp(lesson(true, 3, true))).toBe(35);
  });

  it("compte les caractères à l'entraînement, avec un plafond", () => {
    expect(playXp(practice(0))).toBe(0);
    expect(playXp(practice(5))).toBe(1);
    expect(playXp(practice(200))).toBe(10);
    expect(playXp(practice(5000))).toBe(40);
  });
});

describe("quêtes du jour", () => {
  it("propose trois quêtes, dont une d'XP, identiques pour une date", () => {
    const quests = questsFor("2026-12-01");
    expect(quests).toHaveLength(3);
    expect(quests[0]?.kind).toBe("xp");
    expect(new Set(quests.map((q) => q.kind)).size).toBe(3);
    expect(questsFor("2026-12-01")).toEqual(quests);
  });

  it("varie d'un jour à l'autre", () => {
    const labels = new Set<string>();
    for (let day = 1; day <= 28; day++) {
      const key = `2026-02-${String(day).padStart(2, "0")}`;
      labels.add(
        questsFor(key)
          .map((q) => q.id)
          .join(),
      );
    }
    expect(labels.size).toBeGreaterThan(10);
  });

  it("avance avec les parties et signale les quêtes terminées", () => {
    const key = dayKey(NOON);
    let state = empty();
    const completed: string[] = [];
    for (let i = 0; i < 20; i++) {
      const result = recordRewards(state, practice(400, 98), NOON);
      state = result.state;
      completed.push(...result.rewards.quests.map((q) => q.id));
    }
    // Vingt parties de 20 XP, à 98 % : toutes les quêtes possibles sont
    // faites, sauf celles qui demandent des leçons.
    const progress = questProgress(state, key);
    for (const { quest, done } of progress) {
      const needsLessons = quest.kind === "lessons" || quest.kind === "perfect";
      expect(done).toBe(!needsLessons);
    }
    // Chaque quête est signalée une fois, au moment où elle se termine.
    expect(completed.sort()).toEqual(
      progress
        .filter((p) => p.done)
        .map((p) => p.quest.id)
        .sort(),
    );
    expect(rewardsStore.load()).toEqual(state);
  });

  it("ajoute le bonus des quêtes à l'XP totale", () => {
    let state = empty();
    let earned = 0;
    for (let i = 0; i < 10; i++) {
      const result = recordRewards(state, practice(400, 98), NOON);
      state = result.state;
      earned += result.rewards.xp;
    }
    expect(totalXp(state)).toBe(earned);
    expect(earned).toBeGreaterThan(200);
  });
});

describe("fusion entre appareils", () => {
  it("additionne les appareils sans compter deux fois", () => {
    const key = dayKey(NOON);
    const mine = recordRewards(empty(), practice(200), NOON).state;
    const other: RewardsState = {
      days: {
        [key]: {
          "autre-appareil": {
            xp: 30,
            plays: 2,
            lessons: 1,
            perfect: 0,
            accurate: 0,
            ms: 120_000,
          },
        },
      },
    };
    const merged = mergeRewards(mine, other);
    expect(mergeRewards(other, mine)).toEqual(merged);
    expect(mergeRewards(merged, mine)).toEqual(merged);
    expect(Object.keys(merged.days[key] ?? {}).sort()).toEqual(
      [deviceId(), "autre-appareil"].sort(),
    );
    expect(totalXp(merged)).toBeGreaterThanOrEqual(40);
  });

  it("ignore les données abîmées", () => {
    const decoded = rewardsStore.decode({
      version: 1,
      data: {
        days: {
          "2026-12-01": {
            a: { xp: 5 },
            b: { xp: 1, plays: 1, lessons: 0, perfect: 0, accurate: 0, ms: 0 },
          },
          nimporte: {},
        },
      },
    });
    expect(decoded).toEqual({
      status: "ok",
      value: {
        days: {
          "2026-12-01": {
            b: { xp: 1, plays: 1, lessons: 0, perfect: 0, accurate: 0, ms: 0 },
          },
        },
      },
    });
  });
});

describe("niveaux", () => {
  it("demande un peu plus d'XP à chaque niveau", () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, needed: 50 });
    expect(levelFor(49)).toEqual({ level: 1, into: 49, needed: 50 });
    expect(levelFor(50)).toEqual({ level: 2, into: 0, needed: 75 });
    expect(levelFor(130)).toEqual({ level: 3, into: 5, needed: 100 });
  });
});
