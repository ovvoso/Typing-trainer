import { describe, expect, it } from "vitest";
import { LIVE_START, nextLive, type LiveState } from "./live";

function typeAll(target: string, input: string, from = LIVE_START) {
  let state: LiveState = from;
  for (let i = 1; i <= input.length; i++) {
    state = nextLive(state, input.slice(0, i), target);
  }
  return state;
}

describe("Clac pendant la frappe", () => {
  const target = "abcdefghij".repeat(80);

  it("salue la première touche", () => {
    const state = nextLive(LIVE_START, "a", target);
    expect(state.line?.mood).toBe("happy");
    expect(state.streak).toBe(1);
  });

  it("félicite aux paliers de bonnes touches d'affilée", () => {
    const state = typeAll(target, target.slice(0, 10));
    expect(state.streak).toBe(10);
    expect(state.line?.mood).toBe("cheer");
    expect(state.line?.text.fr).toMatch(/10/);
    const quiet = nextLive(state, target.slice(0, 11), target);
    expect(quiet.said).toBe(state.said);
  });

  it("encourage après une faute qui casse une belle série", () => {
    const good = typeAll(target, target.slice(0, 12));
    const wrong = nextLive(good, `${target.slice(0, 12)}x`, target);
    expect(wrong.streak).toBe(0);
    expect(wrong.line?.mood).toBe("encourage");
  });

  it("conseille de ralentir quand les fautes se rapprochent", () => {
    const first = typeAll(target, "abx");
    expect(first.line?.mood).toBe("happy");
    const second = typeAll(target, "abxdy", first);
    expect(second.line?.mood).toBe("think");
  });

  it("annonce la fin d'un texte court", () => {
    const short = "abcdefghij".repeat(3);
    const state = typeAll(short, short.slice(0, short.length - 12));
    expect(state.line?.text.fr).toMatch(/Presque|quelques/);
  });

  it("repart de zéro quand la saisie est vidée", () => {
    const state = typeAll(target, target.slice(0, 5));
    const reset = nextLive(state, "", target);
    expect(reset.streak).toBe(0);
    expect(reset.line).toBeNull();
  });
});
