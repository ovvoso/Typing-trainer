import { describe, expect, it } from "vitest";
import {
  createEngineState,
  engineReducer,
  missedWords,
  selectStats,
  selectTimeLeft,
  type EngineAction,
  type EngineState,
} from "./engine";
import { createEngineStore } from "./engineStore";

function run(state: EngineState, actions: EngineAction[]): EngineState {
  return actions.reduce(engineReducer, state);
}

function typeText(text: string, startAt = 0, stepMs = 100): EngineAction[] {
  return Array.from(text, (key, i) => ({
    type: "type" as const,
    key,
    now: startAt + i * stepMs,
  }));
}

describe("moteur de frappe", () => {
  it("démarre à la première frappe et compte les caractères corrects", () => {
    const idle = createEngineState("words", 2, ["ab", "cd"]);
    expect(idle.status).toBe("idle");
    expect(idle.target).toBe("ab cd");

    const state = run(idle, typeText("ax", 1000));
    expect(state.status).toBe("running");
    expect(state.startedAt).toBe(1000);
    expect(state.input).toBe("ax");
    expect(state.correctInInput).toBe(1);
    expect(state.correctKeystrokes).toBe(1);
    expect(state.incorrectKeystrokes).toBe(1);
  });

  it("garde les erreurs corrigées dans la précision mais pas dans le WPM net", () => {
    const state = run(createEngineState("words", 2, ["ab", "cd"]), [
      ...typeText("ax", 0),
      { type: "backspace" },
      { type: "type", key: "b", now: 300 },
    ]);

    expect(state.input).toBe("ab");
    expect(state.correctInInput).toBe(2);
    const stats = selectStats(state);
    expect(stats.accuracy).toBe(67);
    expect(stats.correctChars).toBe(2);
    expect(stats.incorrectChars).toBe(0);
    expect(stats.totalKeystrokes).toBe(3);
  });

  it("ignore le retour arrière avant le début de la partie", () => {
    const idle = createEngineState("words", 1, ["ab"]);
    expect(engineReducer(idle, { type: "backspace" })).toBe(idle);
  });

  it("termine le mode words à la fin du texte, avec un dernier échantillon", () => {
    const state = run(
      createEngineState("words", 2, ["ab", "cd"]),
      typeText("ab cd", 0, 250),
    );

    expect(state.status).toBe("finished");
    expect(state.finishedAt).toBe(1000);
    expect(state.samples[state.samples.length - 1]).toMatchObject({
      second: 1,
    });
    // 5 caractères corrects en 1 s = 1 mot en 1/60 min = 60 wpm.
    expect(selectStats(state).wpm).toBe(60);
  });

  it("ignore les frappes une fois la partie terminée", () => {
    const finished = run(
      createEngineState("words", 1, ["a"]),
      typeText("a", 0),
    );
    expect(finished.status).toBe("finished");
    expect(engineReducer(finished, { type: "type", key: "x", now: 10 })).toBe(
      finished,
    );
  });

  it("alimente la heatmap par touche attendue (minuscule)", () => {
    const partial = run(
      createEngineState("words", 2, ["Ab", "a"]),
      typeText("Ab ", 0),
    );
    const state = engineReducer(partial, { type: "type", key: "x", now: 900 });

    expect(state.keyStats).toEqual({
      a: { attempts: 2, errors: 1 },
      b: { attempts: 1, errors: 0 },
      " ": { attempts: 1, errors: 0 },
    });
    // L'état précédent n'est jamais modifié.
    expect(partial.keyStats.a).toEqual({ attempts: 1, errors: 0 });
  });

  it("accepte les caractères accentués (heatmap en minuscule)", () => {
    const state = run(
      createEngineState("words", 2, ["Été", "où"]),
      typeText("Étè où", 0),
    );

    expect(state.status).toBe("finished");
    expect(state.correctInInput).toBe(5);
    expect(state.keyStats["é"]).toEqual({ attempts: 2, errors: 1 });
    expect(state.keyStats["ù"]).toEqual({ attempts: 1, errors: 0 });
  });

  it("prend un échantillon par seconde et termine le mode time à l'heure", () => {
    let state = run(createEngineState("time", 3, ["abc", "def"]), [
      { type: "type", key: "a", now: 0 },
      { type: "tick", now: 1000 },
      { type: "type", key: "b", now: 1500 },
      { type: "tick", now: 2000 },
    ]);

    expect(state.status).toBe("running");
    expect(state.samples.map((s) => s.second)).toEqual([1, 2]);
    expect(selectTimeLeft(state)).toBe(1);

    state = engineReducer(state, { type: "tick", now: 3050 });
    expect(state.status).toBe("finished");
    expect(state.finishedAt).toBe(3000);
    expect(selectTimeLeft(state)).toBe(0);
  });

  it("ne crée jamais deux mesures pour la même seconde", () => {
    const state = run(createEngineState("words", 1, ["abc"]), [
      { type: "type", key: "a", now: 0 },
      { type: "tick", now: 1000 },
      { type: "type", key: "x", now: 1100 },
      { type: "type", key: "c", now: 1300 },
    ]);

    expect(state.status).toBe("finished");
    expect(state.samples.map((s) => s.second)).toEqual([1]);
    expect(state.samples[0]?.errors).toBe(1);
  });

  it("compte les erreurs survenues pendant chaque seconde", () => {
    const state = run(createEngineState("time", 30, ["abcdef"]), [
      { type: "type", key: "x", now: 0 },
      { type: "type", key: "y", now: 200 },
      { type: "tick", now: 1000 },
      { type: "type", key: "c", now: 1200 },
      { type: "tick", now: 2000 },
    ]);
    expect(state.samples.map((s) => s.errors)).toEqual([2, 0]);
  });

  it("rallonge le texte une seule fois pour une longueur donnée", () => {
    const state = createEngineState("time", 30, ["ab"]);
    const extended = engineReducer(state, {
      type: "extend",
      words: ["cd"],
      expectedLength: 2,
    });
    expect(extended.target).toBe("ab cd");

    const again = engineReducer(extended, {
      type: "extend",
      words: ["ef"],
      expectedLength: 2,
    });
    expect(again).toBe(extended);
  });

  it("repart de zéro au reset", () => {
    const played = run(createEngineState("words", 1, ["ab"]), typeText("a"));
    const fresh = engineReducer(played, {
      type: "reset",
      mode: "time",
      amount: 15,
      words: ["xy"],
    });
    expect(fresh).toEqual(createEngineState("time", 15, ["xy"]));
  });
});

describe("store du moteur", () => {
  it("notifie les abonnés uniquement quand l'état change", () => {
    const store = createEngineStore(createEngineState("words", 1, ["ab"]));
    let calls = 0;
    const unsubscribe = store.subscribe(() => {
      calls++;
    });

    store.dispatch({ type: "backspace" }); // sans effet avant le départ
    expect(calls).toBe(0);

    const { prev, next } = store.dispatch({ type: "type", key: "a", now: 0 });
    expect(calls).toBe(1);
    expect(prev.status).toBe("idle");
    expect(next.status).toBe("running");
    expect(store.getState()).toBe(next);

    unsubscribe();
    store.dispatch({ type: "type", key: "b", now: 10 });
    expect(calls).toBe(1);
  });
});

describe("mots ratés", () => {
  it("note les mots où une erreur a été faite, même corrigée", () => {
    let state = createEngineState("words", 3, ["bonjour,", "le", "monde"]);
    const type = (key: string) => {
      state = engineReducer(state, { type: "type", key, now: 1 });
    };
    for (const key of "bonjoue") type(key);
    state = engineReducer(state, { type: "backspace" });
    for (const key of "r, le") type(key);
    // Erreur sur l'espace : compte pour « le ».
    type("x");
    state = engineReducer(state, { type: "backspace" });
    for (const key of " monde") type(key);
    expect(missedWords(state)).toEqual(["bonjour", "le"]);
  });
});
