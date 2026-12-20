/**
 * Fêtes de l'année : pendant chacune, des accessoires de Clac se récupèrent
 * gratuitement et restent ensuite pour toujours.
 *
 * Les fêtes musulmanes suivent le calendrier lunaire : leurs dates
 * grégoriennes viennent d'un tableau (à prolonger chaque année) et peuvent
 * varier d'un jour selon l'observation de la lune, d'où des fenêtres larges.
 * Pâques se calcule (algorithme de Meeus), Noël et le Nouvel An sont fixes.
 */

import type { Text } from "../../shared/i18n";

export type EventId =
  | "ramadan"
  | "korite"
  | "tabaski"
  | "gamou"
  | "easter"
  | "christmas"
  | "newYear";

export interface SeasonEvent {
  id: EventId;
  name: Text;
  /** Mois habituel, pour dire quand la fête revient. */
  season: Text;
}

export const EVENTS: readonly SeasonEvent[] = [
  {
    id: "ramadan",
    name: { fr: "Ramadan", en: "Ramadan" },
    season: { fr: "pendant le Ramadan", en: "during Ramadan" },
  },
  {
    id: "korite",
    name: { fr: "Korité", en: "Eid al-Fitr" },
    season: { fr: "à la Korité", en: "at Eid al-Fitr" },
  },
  {
    id: "tabaski",
    name: { fr: "Tabaski", en: "Eid al-Adha" },
    season: { fr: "à la Tabaski", en: "at Eid al-Adha" },
  },
  {
    id: "gamou",
    name: { fr: "Gamou", en: "Mawlid" },
    season: { fr: "au Gamou", en: "at Mawlid" },
  },
  {
    id: "easter",
    name: { fr: "Pâques", en: "Easter" },
    season: { fr: "à Pâques", en: "at Easter" },
  },
  {
    id: "christmas",
    name: { fr: "Noël", en: "Christmas" },
    season: { fr: "en décembre, pour Noël", en: "in December, for Christmas" },
  },
  {
    id: "newYear",
    name: { fr: "Nouvel An", en: "New Year" },
    season: {
      fr: "fin décembre, pour le Nouvel An",
      en: "late December, for New Year",
    },
  },
];

/** Période d'une fête, bornes comprises, au format `AAAA-MM-JJ`. */
export interface EventWindow {
  start: string;
  end: string;
}

/**
 * Début du Ramadan, Korité (Aïd el-Fitr), Tabaski (Aïd el-Kébir) et Gamou
 * (Maouloud) par année grégorienne de la Korité.
 */
const LUNAR: readonly {
  ramadan: string;
  korite: string;
  tabaski: string;
  gamou: string;
}[] = [
  {
    ramadan: "2026-02-18",
    korite: "2026-03-20",
    tabaski: "2026-05-27",
    gamou: "2026-08-26",
  },
  {
    ramadan: "2027-02-08",
    korite: "2027-03-10",
    tabaski: "2027-05-16",
    gamou: "2027-08-15",
  },
  {
    ramadan: "2028-01-28",
    korite: "2028-02-27",
    tabaski: "2028-05-05",
    gamou: "2028-08-03",
  },
  {
    ramadan: "2029-01-16",
    korite: "2029-02-14",
    tabaski: "2029-04-24",
    gamou: "2029-07-24",
  },
  {
    ramadan: "2030-01-06",
    korite: "2030-02-05",
    tabaski: "2030-04-13",
    gamou: "2030-07-13",
  },
  {
    ramadan: "2030-12-26",
    korite: "2031-01-25",
    tabaski: "2031-04-02",
    gamou: "2031-07-02",
  },
];

function key(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

/** Jour `AAAA-MM-JJ` décalé de `offset` jours. */
function shift(day: string, offset: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return key(new Date(y, m - 1, d + offset));
}

/** Dimanche de Pâques (calendrier grégorien, algorithme de Meeus). */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return key(new Date(year, month - 1, day));
}

/** Toutes les périodes connues d'une fête autour de l'année `year`. */
function windows(id: EventId, year: number): EventWindow[] {
  const years = [year - 1, year, year + 1];
  switch (id) {
    case "ramadan":
      return LUNAR.map((l) => ({
        start: shift(l.ramadan, -1),
        end: shift(l.korite, -2),
      }));
    case "korite":
      return LUNAR.map((l) => ({
        start: shift(l.korite, -1),
        end: shift(l.korite, 6),
      }));
    case "tabaski":
      return LUNAR.map((l) => ({
        start: shift(l.tabaski, -2),
        end: shift(l.tabaski, 7),
      }));
    case "gamou":
      return LUNAR.map((l) => ({
        start: shift(l.gamou, -3),
        end: shift(l.gamou, 4),
      }));
    case "easter":
      return years.map((y) => {
        const sunday = easterSunday(y);
        return { start: shift(sunday, -7), end: shift(sunday, 7) };
      });
    case "christmas":
      return years.map((y) => ({
        start: `${String(y)}-12-01`,
        end: `${String(y)}-12-31`,
      }));
    case "newYear":
      return years.map((y) => ({
        start: `${String(y)}-12-26`,
        end: `${String(y + 1)}-01-10`,
      }));
  }
}

/** Période en cours de la fête, ou `null`. */
export function currentWindow(id: EventId, now: Date): EventWindow | null {
  const today = key(now);
  return (
    windows(id, now.getFullYear()).find(
      (w) => w.start <= today && today <= w.end,
    ) ?? null
  );
}

/** Fêtes en cours, dans l'ordre de `EVENTS`. */
export function activeEvents(now: Date): SeasonEvent[] {
  return EVENTS.filter((event) => currentWindow(event.id, now) !== null);
}

export function eventById(id: EventId): SeasonEvent {
  const event = EVENTS.find((e) => e.id === id);
  if (!event) throw new Error(`Fête inconnue : ${id}`);
  return event;
}

/** Date `AAAA-MM-JJ` lisible (« 31 décembre »). */
export function formatDay(day: string, locale: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
  });
}
