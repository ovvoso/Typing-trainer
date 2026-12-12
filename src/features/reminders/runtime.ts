import { dayKey } from "../../shared/day";
import type { DailyState } from "../goals/daily";
import {
  notificationSupport,
  showReminder,
  syncInBackground,
} from "./notifications";
import type { Locale } from "../../shared/i18n";
import type { ReminderSettings } from "./reminderSettings";
import { dueReminder, snapshotOf } from "./reminders";
import { markShown, readSnapshot, writeSnapshot } from "./snapshotStore";

/**
 * Partie « lourde » des rappels (IndexedDB, notifications), chargée à part
 * pour ne pas alourdir le premier affichage.
 */

export function saveSnapshot(
  settings: ReminderSettings,
  daily: DailyState,
  locale: Locale,
): Promise<void> {
  return writeSnapshot(snapshotOf(settings, daily, Date.now(), locale));
}

export { syncInBackground };

/** Montre le rappel du jour s'il est dû et que l'app est cachée. */
export async function remindIfDue(): Promise<void> {
  if (
    document.visibilityState !== "hidden" ||
    notificationSupport() !== "granted"
  ) {
    return;
  }
  const now = Date.now();
  const notice = dueReminder(await readSnapshot(), now);
  if (!notice) return;
  await showReminder(notice);
  await markShown(dayKey(now));
}
