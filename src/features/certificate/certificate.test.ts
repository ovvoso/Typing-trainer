import { describe, expect, it } from "vitest";
import {
  certificateCode,
  durationLabel,
  keepBest,
  levelOf,
  MIN_ACCURACY,
  testResult,
} from "./certificate";

describe("certificat", () => {
  it("écrit la durée du test en toutes lettres", () => {
    expect(durationLabel(60).fr).toBe("une minute");
    expect(durationLabel(120).en).toBe("2 minutes");
    expect(durationLabel(30).fr).toBe("30 secondes");
  });

  it("donne le niveau d'après la vitesse", () => {
    expect(levelOf(0).name.fr).toBe("Débutant");
    expect(levelOf(19).name.en).toBe("Beginner");
    expect(levelOf(20).name.fr).toBe("Intermédiaire");
    expect(levelOf(35).name.fr).toBe("Confirmé");
    expect(levelOf(50).name.fr).toBe("Avancé");
    expect(levelOf(120).name.fr).toBe("Expert");
  });

  it("calcule un code stable, qui change avec le contenu", () => {
    const base = {
      name: "Awa",
      wpm: 42,
      accuracy: 96,
      date: 1_764_600_000_000,
    };
    const code = certificateCode(base);
    expect(code).toMatch(/^FRP-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(certificateCode({ ...base, name: " awa " })).toBe(code);
    expect(certificateCode({ ...base, wpm: 43 })).not.toBe(code);
    // Les certificats AZERTY gardent le code des premiers certificats.
    expect(certificateCode({ ...base, layout: "azerty" })).toBe(code);
    expect(certificateCode({ ...base, layout: "bepo" })).not.toBe(code);
  });

  it("refuse le certificat sous la précision minimale", () => {
    expect(testResult("Awa", 60, MIN_ACCURACY - 1, 1)).toEqual({
      valid: false,
      accuracy: MIN_ACCURACY - 1,
    });
    const ok = testResult(" Awa ", 60, MIN_ACCURACY, 1);
    expect(ok.valid && ok.certificate.name).toBe("Awa");
  });

  it("garde le meilleur certificat", () => {
    const make = (wpm: number, accuracy: number) => ({
      name: "Awa",
      wpm,
      accuracy,
      date: 1,
      code: String(wpm),
    });
    let state = keepBest({ best: null }, make(40, 95));
    state = keepBest(state, make(38, 99));
    expect(state.best?.wpm).toBe(40);
    state = keepBest(state, make(40, 97));
    expect(state.best?.accuracy).toBe(97);
  });
});
