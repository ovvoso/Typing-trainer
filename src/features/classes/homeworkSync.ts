import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserData } from "../sync/userData";
import { fetchAssignments, fetchClasses, fetchDone, markDone } from "./api";
import { completion } from "./classes";
import { saveHomework, type HomeworkItem } from "./homework";

/**
 * Relit les devoirs des classes suivies, enregistre ceux que les données de
 * l'élève prouvent faits, et garde le résultat sur l'appareil.
 */
export async function refreshHomework(
  client: SupabaseClient,
  userId: string,
  data: Pick<UserData, "history" | "lessons">,
): Promise<readonly HomeworkItem[]> {
  const { joined } = await fetchClasses(client, userId);
  const names = new Map(joined.map((c) => [c.id, c.name]));
  const assignments = await fetchAssignments(
    client,
    joined.map((c) => c.id),
  );
  const done = new Set(
    (
      await fetchDone(
        client,
        assignments.map((a) => a.id),
      )
    )
      .filter((d) => d.userId === userId)
      .map((d) => d.assignmentId),
  );
  for (const assignment of assignments) {
    if (done.has(assignment.id)) continue;
    const proof = completion(assignment, data);
    if (proof && (await markDone(client, assignment.id, proof))) {
      done.add(assignment.id);
    }
  }
  const items = assignments.map((a) => ({
    ...a,
    className: names.get(a.classId) ?? "",
    done: done.has(a.id),
  }));
  saveHomework({ items });
  return items;
}
