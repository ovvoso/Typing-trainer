import { describe, expect, it } from "vitest";
import { LEGAL_DOCS } from "./content";

describe("textes légaux", () => {
  it("chaque texte a des sections uniques et non vides", () => {
    for (const doc of Object.values(LEGAL_DOCS)) {
      const titles = doc.sections.map((s) => s.title);
      expect(new Set(titles).size).toBe(titles.length);
      for (const section of doc.sections) {
        expect(section.paragraphs.length).toBeGreaterThan(0);
        expect(new Set(section.paragraphs).size).toBe(
          section.paragraphs.length,
        );
      }
    }
  });

  it("les conditions de vente excluent tout renouvellement automatique", () => {
    const text = JSON.stringify(LEGAL_DOCS.sales);
    expect(text).toContain("jamais renouvelé automatiquement");
  });
});
