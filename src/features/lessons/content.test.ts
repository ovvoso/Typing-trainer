import { describe, expect, it } from "vitest";
import { LAYOUTS, strokeFor } from "../keyboard/layout";
import { generateWords } from "../typing/generate";
import { lessons } from "./catalog";
import { LESSON_CONTENT, type LessonContent } from "./content";

function allText(content: LessonContent): string {
  return [...(content.list ?? []), ...(content.texts ?? [])].join(" ");
}

describe("contenu des leçons", () => {
  const withContent = lessons.flatMap((lesson) =>
    lesson.content ? [{ lesson, content: LESSON_CONTENT[lesson.content] }] : [],
  );

  it("propose assez de mots ou de textes à chaque leçon", () => {
    expect(withContent.length).toBeGreaterThan(40);
    for (const { lesson, content } of withContent) {
      const size = (content.list?.length ?? 0) + (content.texts?.length ?? 0);
      expect(size, lesson.id).toBeGreaterThanOrEqual(content.texts ? 3 : 12);
    }
  });

  it.each(Object.values(LAYOUTS).map((layout) => [layout.name, layout]))(
    "n'utilise que des caractères tapables en %s",
    (_, layout) => {
      const missing = new Set<string>();
      for (const content of Object.values(LESSON_CONTENT)) {
        for (const char of allText(content)) {
          if (!strokeFor(char, layout)) missing.add(char);
        }
      }
      expect([...missing]).toEqual([]);
    },
  );

  it("reste dans les touches déjà apprises à ce stade du parcours", () => {
    for (const { lesson, content } of withContent) {
      const allowed = new Set(`${lesson.keys} `);
      const outside = new Set(
        Array.from(allText(content)).filter((char) => !allowed.has(char)),
      );
      expect([...outside], lesson.id).toEqual([]);
    }
  });

  it("recopie les textes suivis en entier", () => {
    const texts = ["Un deux trois.", "Quatre cinq."];
    const words = generateWords(4, {
      lesson: { keys: "", newKeys: "", texts },
    });
    const joined = words.join(" ");
    expect(texts.every((t) => joined.includes(t))).toBe(true);
  });

  it("tire les mots imposés de la liste", () => {
    const list = ["@ami", "#code", "moi@mail"];
    const words = generateWords(30, {
      lesson: { keys: "", newKeys: "", words: true, list },
    });
    expect(words).toHaveLength(30);
    for (const w of words) expect(list).toContain(w);
  });
});
