/** Heure du rappel quotidien, au format `HH:MM` (24 h, heure locale). */

export const DEFAULT_TIME = "19:00";

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Heure `HH:MM` (24 h). */
export function isTime(value: unknown): value is string {
  return typeof value === "string" && TIME.test(value);
}

/** Instant du rappel le jour de `now` (heure locale). */
export function reminderAt(time: string, now: number): number {
  const match = TIME.exec(time);
  const d = new Date(now);
  d.setHours(Number(match?.[1] ?? 19), Number(match?.[2] ?? 0), 0, 0);
  return d.getTime();
}

/** « 19 h », « 7 h 30 » ; en anglais « 7:00 PM ». */
export function formatTime(time: string, locale: "fr" | "en" = "fr"): string {
  const match = TIME.exec(time);
  if (!match) return time;
  if (locale === "en") {
    const h = Number(match[1]);
    const suffix = h < 12 ? "AM" : "PM";
    return `${String(h % 12 === 0 ? 12 : h % 12)}:${match[2] ?? "00"} ${suffix}`;
  }
  const hours = String(Number(match[1]));
  return match[2] === "00" ? `${hours} h` : `${hours} h ${match[2] ?? ""}`;
}
