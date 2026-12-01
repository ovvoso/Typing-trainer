/**
 * Jours du calendrier de l'utilisateur (heure locale). Sans dépendance au
 * navigateur : utilisable aussi dans le service worker.
 */

/** Date locale au format `AAAA-MM-JJ` (le jour de l'utilisateur, pas l'UTC). */
export function dayKey(time: number): string {
  const d = new Date(time);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

/** Même heure, `offset` jours plus tôt ou plus tard (gère les changements d'heure). */
export function shiftDays(time: number, offset: number): number {
  const d = new Date(time);
  d.setDate(d.getDate() + offset);
  return d.getTime();
}
