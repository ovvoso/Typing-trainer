import { describe, expect, it } from "vitest";
import { activeEvents, currentWindow, easterSunday, EVENTS } from "./events";

const ids = (date: Date) => activeEvents(date).map((e) => e.id);

describe("fêtes de l'année", () => {
  it("calcule le dimanche de Pâques", () => {
    expect(easterSunday(2026)).toBe("2026-04-05");
    expect(easterSunday(2027)).toBe("2027-03-28");
    expect(easterSunday(2028)).toBe("2028-04-16");
  });

  it("trouve les fêtes en cours", () => {
    expect(ids(new Date(2026, 11, 20))).toEqual(["christmas"]);
    expect(ids(new Date(2026, 11, 28))).toEqual(["christmas", "newYear"]);
    expect(ids(new Date(2027, 0, 5))).toEqual(["newYear"]);
    expect(ids(new Date(2027, 1, 20))).toEqual(["ramadan"]);
    expect(ids(new Date(2027, 2, 12))).toEqual(["korite"]);
    expect(ids(new Date(2027, 4, 16))).toEqual(["tabaski"]);
    expect(ids(new Date(2027, 7, 15))).toEqual(["gamou"]);
    expect(ids(new Date(2027, 2, 28))).toEqual(["easter"]);
    expect(ids(new Date(2027, 9, 10))).toEqual([]);
  });

  it("donne la fin de la période en cours", () => {
    expect(currentWindow("christmas", new Date(2026, 11, 20))).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(currentWindow("newYear", new Date(2027, 0, 3))?.end).toBe(
      "2027-01-10",
    );
  });

  it("connaît les fêtes musulmanes jusqu'en 2031", () => {
    for (const id of ["ramadan", "korite", "tabaski", "gamou"] as const) {
      const year = [2026, 2027, 2028, 2029, 2030].filter((y) =>
        Array.from({ length: 365 }, (_, d) => new Date(y, 0, 1 + d)).some(
          (date) => currentWindow(id, date) !== null,
        ),
      );
      expect(year, id).toEqual([2026, 2027, 2028, 2029, 2030]);
    }
    expect(EVENTS).toHaveLength(7);
  });
});
