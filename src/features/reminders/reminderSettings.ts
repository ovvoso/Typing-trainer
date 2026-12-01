import { useSyncExternalStore } from "react";
import { createCollection, isRecord } from "../../shared/storage";
import { DEFAULT_TIME, isTime } from "./time";

/** Réglages des rappels, propres à cet appareil (ses notifications). */
export interface ReminderSettings {
  enabled: boolean;
  /** Heure du rappel, `HH:MM`. */
  time: string;
}

const store = createCollection<ReminderSettings>({
  name: "reminders",
  version: 1,
  defaultValue: () => ({ enabled: false, time: DEFAULT_TIME }),
  parse: (data) =>
    isRecord(data) && typeof data.enabled === "boolean" && isTime(data.time)
      ? { enabled: data.enabled, time: data.time }
      : null,
});

let current = store.load();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function get(): ReminderSettings {
  return current;
}

export function updateReminderSettings(patch: Partial<ReminderSettings>) {
  current = { ...current, ...patch };
  store.save(current);
  for (const listener of listeners) listener();
}

export function useReminderSettings(): ReminderSettings {
  return useSyncExternalStore(subscribe, get);
}
