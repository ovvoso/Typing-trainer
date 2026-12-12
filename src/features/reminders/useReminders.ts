import { useEffect } from "react";
import type { DailyState } from "../goals/daily";
import { useReminderSettings } from "./reminderSettings";
import { reminderAt } from "./time";
import { useLocale } from "../../shared/i18n";

/** Vérification tant que l'app reste ouverte en arrière-plan. */
const CHECK_MS = 5 * 60_000;

const runtime = () => import("./runtime");

function ignore() {
  // Stockage ou notifications indisponibles : pas de rappel, rien de cassé.
}

/**
 * Rappels d'entraînement : tient l'instantané à jour pour le service worker
 * et, tant que l'app est ouverte dans un onglet caché, montre le rappel à
 * l'heure choisie. On ne dérange jamais quelqu'un qui a l'app sous les yeux.
 */
export function useReminders(daily: DailyState): void {
  const settings = useReminderSettings();
  const locale = useLocale();

  useEffect(() => {
    runtime()
      .then((r) => r.saveSnapshot(settings, daily, locale))
      .catch(ignore);
  }, [settings, daily, locale]);

  useEffect(() => {
    runtime()
      .then((r) => r.syncInBackground(settings.enabled))
      .catch(ignore);
  }, [settings.enabled]);

  useEffect(() => {
    if (!settings.enabled) return;
    const check = () => {
      runtime()
        .then((r) => r.remindIfDue())
        .catch(ignore);
    };
    const interval = window.setInterval(check, CHECK_MS);
    const delay = reminderAt(settings.time, Date.now()) - Date.now();
    const timer = delay > 0 ? window.setTimeout(check, delay + 1000) : 0;
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [settings]);
}
