import { describe, expect, it } from "vitest";
import { LAYOUTS, strokeFor } from "../keyboard/layout";
import { chaptersFor, findLesson, lessonIndex, lessons } from "./catalog";

const LAYOUT_LIST = Object.values(LAYOUTS).map(
  (layout) => [layout.name, layout] as const,
);

describe("parcours selon la disposition", () => {
  it.each(LAYOUT_LIST)("garde les mêmes leçons en %s", (_, layout) => {
    const ids = chaptersFor(layout.id).flatMap((c) =>
      c.lessons.map((l) => l.id),
    );
    expect(ids).toEqual(lessons.map((l) => l.id));
  });

  it.each(LAYOUT_LIST)(
    "n'introduit que des touches de la rangée annoncée en %s",
    (_, layout) => {
      const [, top, home, bottom] = layout.rows;
      const rows = { home, top, bottom };
      for (const chapter of chaptersFor(layout.id).slice(0, 3)) {
        const row = rows[chapter.id as keyof typeof rows] ?? [];
        const onRow = new Set(row.map((k) => k.base));
        for (const lesson of chapter.lessons) {
          for (const char of lesson.newKeys) {
            const stroke = strokeFor(char, layout);
            expect(stroke, `${lesson.id} ${char}`).not.toBeNull();
            expect(onRow.has(char), `${lesson.id} ${char}`).toBe(true);
          }
        }
      }
    },
  );

  it.each(LAYOUT_LIST)("apprend tout l'alphabet en %s", (_, layout) => {
    const test = findLesson("bottom-test", layout.id);
    const known = new Set(test?.keys);
    const missing = Array.from("abcdefghijklmnopqrstuvwxyz").filter(
      (c) => !known.has(c),
    );
    expect(missing).toEqual([]);
  });

  it.each(LAYOUT_LIST)(
    "fait travailler les nouvelles touches seules, puis mêlées en %s",
    (_, layout) => {
      const gh = findLesson("home-gh", layout.id);
      const mix = findLesson("home-gh-mix", layout.id);
      expect(gh?.keys).toBe(gh?.newKeys);
      expect(mix?.keys.length).toBe(4);
      expect(mix?.newKeys).toBe(gh?.newKeys);
      // Rangée du haut : la touche seule, depuis sa touche de repos.
      const e = findLesson("top-e", layout.id);
      expect(e?.keys.length).toBe(2);
      expect(findLesson("top-e-mix", layout.id)?.keys.length).toBe(
        (findLesson("home-test", layout.id)?.keys.length ?? 0) + 1,
      );
    },
  );

  it("nomme les touches de chaque disposition", () => {
    expect(findLesson("l1", "azerty")?.name.fr).toBe("Index : f et j");
    expect(findLesson("l1", "bepo")?.name.fr).toBe("Index : e et t");
    expect(findLesson("l3", "qwerty")?.name.fr).toBe("Auriculaires : a et ;");
    expect(findLesson("l3", "qwerty")?.name.en).toBe("Little fingers: a and ;");
    expect(findLesson("home-gh-mix", "azerty")?.name.en).toBe(
      "Together: f, g, h and j",
    );
  });

  it("donne le même rang à une leçon quelle que soit la disposition", () => {
    const bepo = findLesson("top-test", "bepo");
    const azerty = findLesson("top-test");
    expect(bepo && lessonIndex(bepo)).toBe(azerty && lessonIndex(azerty));
    expect(bepo && lessonIndex(bepo)).toBeGreaterThan(0);
  });
});
