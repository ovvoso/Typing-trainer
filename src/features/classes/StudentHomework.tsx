import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { useT } from "../../shared/i18n";
import { Card } from "../../shared/ui/Card";
import { loadClient } from "../account/client";
import { fetchAssignments, fetchDone } from "./api";
import type { Assignment } from "./classes";
import { DueDate } from "./HomeworkItem";
import { homeworkGoal, useLessonName } from "./homeworkText";

/** Devoirs de la classe et ce que cet élève en a fait (fiche élève). */
export function StudentHomework({
  classId,
  userId,
}: {
  classId: string;
  userId: string;
}) {
  const t = useT();
  const lessonName = useLessonName();
  const [now] = useState(Date.now);
  const [items, setItems] = useState<
    { assignment: Assignment; done: boolean }[] | null
  >(null);

  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    void (async () => {
      const client = await loadClient();
      const assignments = await fetchAssignments(client, [classId]);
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
      if (isAlive()) {
        setItems(
          assignments.map((assignment) => ({
            assignment,
            done: done.has(assignment.id),
          })),
        );
      }
    })()
      // Serveur sans devoirs, ou hors ligne : la carte reste cachée.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [classId, userId]);

  if (!items || items.length === 0) return null;
  const doneCount = items.filter((i) => i.done).length;

  return (
    <Card
      title={t({ fr: "Devoirs", en: "Homework" })}
      aside={
        <span className="text-sm font-extrabold text-text tabular-nums">
          {t({
            fr: `${String(doneCount)}/${String(items.length)} faits`,
            en: `${String(doneCount)}/${String(items.length)} done`,
          })}
        </span>
      }
    >
      <ul className="flex flex-col gap-2">
        {items.map(({ assignment, done }) => (
          <li
            key={assignment.id}
            className="flex items-center gap-3 rounded-2xl border-2 border-border bg-bg p-3"
          >
            {done ? (
              <CheckCircle2
                size={22}
                className="shrink-0 text-success"
                aria-label={t({ fr: "Fait", en: "Done" })}
              />
            ) : (
              <CircleDashed
                size={22}
                className="shrink-0 text-subtle"
                aria-label={t({ fr: "Pas encore fait", en: "Not done yet" })}
              />
            )}
            <span className="flex min-w-0 flex-col">
              <span className="font-bold text-text">
                {t(homeworkGoal(assignment, lessonName))}
              </span>
              <DueDate assignment={assignment} now={now} done={done} />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
