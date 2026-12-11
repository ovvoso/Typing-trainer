import { describe, expect, it } from "vitest";
import { lessonMoment, mascotLine, practiceMoment } from "./messages";

describe("mascotte", () => {
  it("choisit le moment le plus marquant d'une fin de leçon", () => {
    const base = {
      passed: true,
      stars: 2,
      test: false,
      badges: 0,
      goalReached: false,
    };
    expect(lessonMoment(base)).toBe("lessonPassed");
    expect(lessonMoment({ ...base, stars: 3 })).toBe("lessonPerfect");
    expect(lessonMoment({ ...base, test: true })).toBe("testPassed");
    expect(lessonMoment({ ...base, goalReached: true })).toBe("goalReached");
    expect(lessonMoment({ ...base, goalReached: true, badges: 2 })).toBe(
      "badge",
    );
    expect(lessonMoment({ ...base, passed: false, badges: 1 })).toBe(
      "lessonFailed",
    );
  });

  it("fête les records à l'entraînement", () => {
    expect(
      practiceMoment({ record: false, badges: 0, goalReached: false }),
    ).toBe("practice");
    expect(practiceMoment({ record: true, badges: 0, goalReached: true })).toBe(
      "record",
    );
    expect(practiceMoment({ record: true, badges: 1, goalReached: true })).toBe(
      "badge",
    );
  });

  it("tire une phrase et une humeur adaptées", () => {
    expect(mascotLine("lessonFailed", () => 0)).toEqual({
      mood: "encourage",
      text: {
        fr: "Pas grave, on réessaie ensemble !",
        en: "No worries, let's try again together!",
      },
    });
    expect(mascotLine("welcome", () => 0.99).mood).toBe("wave");
    expect(mascotLine("lessonPerfect", () => 0.99).text.en).not.toBe("");
  });
});

describe("course contre le fantôme", () => {
  it("réagit au résultat de la course", () => {
    const base = { record: false, badges: 0, goalReached: false };
    expect(practiceMoment({ ...base, ghostDelta: 3 })).toBe("ghostBeaten");
    expect(practiceMoment({ ...base, ghostDelta: 0 })).toBe("ghostLost");
    expect(practiceMoment({ ...base, ghostDelta: null })).toBe("practice");
  });
});
