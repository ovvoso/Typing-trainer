/**
 * Devoirs de l'élève, gardés sur l'appareil : la carte des leçons les montre
 * sans attendre le serveur. Mis à jour après les parties (voir
 * useClassSync) et à l'ouverture de la page Classes.
 */

import { useSyncExternalStore } from "react";
import { createCollection, isRecord } from "../../shared/storage";
import { parseAssignment, type Assignment } from "./classes";

export interface HomeworkItem extends Assignment {
  className: string;
  done: boolean;
}

export interface HomeworkState {
  items: HomeworkItem[];
}

function parseItem(value: unknown): HomeworkItem | null {
  if (!isRecord(value) || typeof value.className !== "string") return null;
  // Même format que le serveur, pour réutiliser sa validation.
  const assignment = parseAssignment({
    id: value.id,
    class_id: value.classId,
    kind: value.kind,
    lesson_id: value.lessonId,
    target_wpm: value.targetWpm,
    target_accuracy: value.targetAccuracy,
    due_on: value.dueOn,
    created_at:
      typeof value.createdAt === "number"
        ? new Date(value.createdAt).toISOString()
        : null,
  });
  return assignment
    ? { ...assignment, className: value.className, done: value.done === true }
    : null;
}

export const homeworkStore = createCollection<HomeworkState>({
  name: "class-homework",
  version: 1,
  defaultValue: () => ({ items: [] }),
  parse: (data) =>
    isRecord(data) && Array.isArray(data.items)
      ? {
          items: data.items.flatMap((item) => {
            const parsed = parseItem(item);
            return parsed ? [parsed] : [];
          }),
        }
      : null,
});

const listeners = new Set<() => void>();
let current = homeworkStore.load();

export function saveHomework(next: HomeworkState): void {
  current = next;
  homeworkStore.save(next);
  for (const listener of listeners) listener();
}

/** Les devoirs de l'élève (à faire en premier, puis faits). */
export function useHomework(): readonly HomeworkItem[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => current.items,
  );
}

/** Plus de classe suivie : plus de devoirs sur cet appareil. */
export function clearHomework(): void {
  if (current.items.length > 0) saveHomework({ items: [] });
}
