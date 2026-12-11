import { beforeEach, describe, expect, it } from "vitest";
import { chapters, type Chapter } from "./catalog";
import {
  chapterComplete,
  isLegend,
  LEGEND_MAX_WORDS,
  legendBase,
  legendId,
  legendLesson,
  legendSeconds,
  saveLegend,
} from "./legend";
import {
  loadProgress,
  mergeProgress,
  saveLessonResult,
  type LessonProgress,
} from "./progress";

function chapter(id: string): Chapter {
  const found = chapters.find((c) => c.id === id);
  if (!found) throw new Error(`chapitre ${id} introuvable`);
  return found;
}

/** Toutes les leçons du chapitre validées. */
function completed(c: Chapter): LessonProgress {
  return Object.fromEntries(
    c.lessons.map((l) => [
      l.id,
      { passed: true, bestWpm: 30, bestAcc: 96, stars: 2 },
    ]),
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe("défis légendaires", () => {
  it("rejoue la dernière leçon du chapitre, raccourcie", () => {
    for (const c of chapters) {
      const played = legendLesson(c);
      const base = legendBase(c);
      expect(played?.id).toBe(legendId(c));
      expect(played?.id.startsWith("legende-")).toBe(true);
      expect(played?.keys).toBe(base?.keys);
      expect(played?.length).toBe(
        Math.min(base?.length ?? 0, LEGEND_MAX_WORDS),
      );
    }
  });

  it("s'ouvre quand tout le chapitre est validé", () => {
    const home = chapter("home");
    const progress = completed(home);
    expect(chapterComplete(home, progress)).toBe(true);
    const [first] = home.lessons;
    if (!first) throw new Error("chapitre vide");
    expect(
      chapterComplete(home, {
        ...progress,
        [first.id]: { passed: false, bestWpm: 5, bestAcc: 70, stars: 0 },
      }),
    ).toBe(false);
  });

  it("accorde le temps de la vitesse visée", () => {
    const played = legendLesson(chapter("home"));
    if (!played) throw new Error("défi introuvable");
    // 5 caractères par mot : `targetWpm` mots par minute.
    const chars = played.targetWpm * 5;
    expect(legendSeconds(played, chars)).toBe(60);
    expect(legendSeconds(played, chars + 1)).toBe(61);
  });

  it("enregistre la réussite, gardée par les fusions et les leçons rejouées", () => {
    const home = chapter("home");
    const progress = saveLegend(completed(home), home);
    expect(isLegend(home, progress)).toBe(true);
    expect(isLegend(home, loadProgress())).toBe(true);
    expect(isLegend(home, completed(home))).toBe(false);

    // Fusion avec un appareil qui ne l'a pas : la couronne reste.
    expect(isLegend(home, mergeProgress(completed(home), progress))).toBe(true);
    expect(isLegend(home, mergeProgress(progress, completed(home)))).toBe(true);
    // Rejouer la dernière leçon ne l'efface pas.
    const base = legendBase(home);
    if (!base) throw new Error("chapitre vide");
    expect(isLegend(home, saveLessonResult(progress, base, 10, 80))).toBe(true);
  });

  it("ne fait rien si la leçon finale n'est pas validée", () => {
    const home = chapter("home");
    expect(saveLegend({}, home)).toEqual({});
  });
});
