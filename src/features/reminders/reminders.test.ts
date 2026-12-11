import { describe, expect, it } from "vitest";
import {
  dueReminder,
  parseSnapshot,
  snapshotOf,
  type ReminderSnapshot,
} from "./reminders";
import { formatTime, isTime, reminderAt } from "./time";

/** `day` décembre 2026 à `hour` h `minute` (heure locale). */
function at(day: number, hour: number, minute = 0): number {
  return new Date(2026, 11, day, hour, minute).getTime();
}

function met(ms = 600_000) {
  return { met: true, ms: { a: ms } };
}

const SETTINGS = { enabled: true, time: "19:00" };

function snapshot(
  days: Record<string, { met: boolean; ms: Record<string, number> }>,
  now: number,
  lastShownDay: string | null = null,
): ReminderSnapshot {
  return {
    ...snapshotOf(SETTINGS, { goalMinutes: 10, days }, now),
    lastShownDay,
  };
}

describe("heure du rappel", () => {
  it("accepte seulement HH:MM", () => {
    expect(isTime("07:30")).toBe(true);
    expect(isTime("24:00")).toBe(false);
    expect(isTime("7:30")).toBe(false);
  });

  it("se place le jour même, à l'heure locale", () => {
    expect(reminderAt("07:30", at(1, 15))).toBe(at(1, 7, 30));
  });

  it("s'affiche à la française", () => {
    expect(formatTime("19:00")).toBe("19 h");
    expect(formatTime("07:30")).toBe("7 h 30");
    expect(formatTime("19:00", "en")).toBe("7:00 PM");
    expect(formatTime("00:15", "en")).toBe("12:15 AM");
  });
});

describe("instantané", () => {
  it("retient la série qui finit au dernier jour réussi", () => {
    const s = snapshotOf(
      SETTINGS,
      {
        goalMinutes: 10,
        days: {
          "2026-11-27": met(),
          "2026-11-29": met(),
          "2026-11-30": met(),
          "2026-12-01": { met: false, ms: { a: 120_000, b: 60_000 } },
        },
      },
      at(1, 12),
    );
    expect(s).toMatchObject({
      lastMetDay: "2026-11-30",
      streak: 2,
      practicedDay: "2026-12-01",
      practicedMs: 180_000,
    });
  });

  it("rejette un instantané abîmé", () => {
    const good = snapshot({}, at(1, 12));
    expect(parseSnapshot(good)).toEqual(good);
    expect(parseSnapshot({ ...good, time: "25:00" })).toBeNull();
    expect(parseSnapshot(null)).toBeNull();
  });
});

describe("rappel dû", () => {
  const days = { "2026-11-30": met() };

  it("attend l'heure choisie", () => {
    expect(dueReminder(snapshot(days, at(1, 12)), at(1, 18, 59))).toBeNull();
    expect(dueReminder(snapshot(days, at(1, 12)), at(1, 19))).not.toBeNull();
  });

  it("se tait si l'objectif est atteint, déjà rappelé ou désactivé", () => {
    const done = snapshot({ ...days, "2026-12-01": met() }, at(1, 12));
    expect(dueReminder(done, at(1, 20))).toBeNull();
    expect(
      dueReminder(snapshot(days, at(1, 12), "2026-12-01"), at(1, 20)),
    ).toBeNull();
    expect(
      dueReminder({ ...snapshot(days, at(1, 12)), enabled: false }, at(1, 20)),
    ).toBeNull();
    expect(dueReminder(null, at(1, 20))).toBeNull();
  });

  it("parle de la série en jeu et du temps restant", () => {
    const s = snapshot(
      { ...days, "2026-12-01": { met: false, ms: { a: 180_000 } } },
      at(1, 12),
    );
    expect(dueReminder(s, at(1, 20))).toEqual({
      title: "🔥 Ta série de 1 jour est en jeu",
      body: "Encore 7 minutes de frappe pour la garder. Clac t'attend !",
    });
  });

  it("ne parle plus d'une série déjà perdue", () => {
    // Instantané écrit le 30 novembre (« 0 décembre ») : le 2 au soir, la
    // série s'est arrêtée le 1er.
    const s = snapshot(days, at(0, 12));
    expect(dueReminder(s, at(2, 20))?.title).toBe("C'est l'heure de taper !");
    expect(dueReminder(s, at(2, 20))?.body).toBe(
      "10 minutes suffisent pour ton objectif du jour.",
    );
  });

  it("écrit le rappel dans la langue de l'app", () => {
    const s = {
      ...snapshot(
        { ...days, "2026-12-01": { met: false, ms: { a: 180_000 } } },
        at(1, 12),
      ),
      locale: "en" as const,
    };
    expect(dueReminder(s, at(1, 20))).toEqual({
      title: "🔥 Your 1-day streak is on the line",
      body: "7 minutes more of typing to keep it. Clac is waiting!",
    });
    expect(parseSnapshot({ ...s, locale: undefined })?.locale).toBe("fr");
  });
});
