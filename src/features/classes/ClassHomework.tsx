import { useEffect, useId, useState, type FormEvent } from "react";
import { NotebookPen, Plus, Trash2 } from "lucide-react";
import { dayKey } from "../../shared/day";
import { useT, type Text } from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { Segmented } from "../../shared/ui/Segmented";
import { INPUT, LABEL } from "../account/fields";
import { loadClient } from "../account/client";
import { useLayout } from "../keyboard/LayoutContext";
import { chaptersFor } from "../lessons/catalog";
import {
  assign,
  ClassesUnavailableError,
  explainClassError,
  fetchAssignments,
  fetchDone,
  unassign,
} from "./api";
import type { Assignment, AssignmentDone, ClassMember } from "./classes";
import { DueDate } from "./HomeworkItem";
import { homeworkGoal, useLessonName } from "./homeworkText";

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error"; message: Text }
  | { status: "ready"; assignments: Assignment[]; done: AssignmentDone[] };

/** Devoirs d'une classe, pour son formateur : en donner, voir qui les a faits. */
export function ClassHomework({
  classId,
  members,
}: {
  classId: string;
  members: readonly ClassMember[];
}) {
  const t = useT();
  const [view, setView] = useState<View>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [now] = useState(Date.now);
  const refresh = () => {
    setVersion((v) => v + 1);
  };

  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    void (async () => {
      let next: View;
      try {
        const client = await loadClient();
        const assignments = await fetchAssignments(client, [classId]);
        const done = await fetchDone(
          client,
          assignments.map((a) => a.id),
        );
        next = { status: "ready", assignments, done };
      } catch (error) {
        next =
          error instanceof ClassesUnavailableError
            ? { status: "unavailable" }
            : { status: "error", message: explainClassError(error) };
      }
      if (isAlive()) setView(next);
    })();
    return () => {
      alive = false;
    };
  }, [classId, version]);

  return (
    <Card
      title={t({ fr: "Devoirs", en: "Homework" })}
      icon={<NotebookPen size={22} aria-hidden="true" />}
      description={t({
        fr: "Donne une leçon ou un objectif de vitesse à toute la classe. Les devoirs sont validés automatiquement quand l'élève les réussit.",
        en: "Give a lesson or a speed goal to the whole class. Homework is checked off automatically when the student succeeds.",
      })}
    >
      {view.status === "loading" && (
        <p className="text-sm font-bold text-subtle">
          {t({ fr: "Chargement…", en: "Loading…" })}
        </p>
      )}
      {view.status === "unavailable" && (
        <p className="text-sm text-subtle">
          {t({
            fr: "Les devoirs ne sont pas encore activés sur le serveur.",
            en: "Homework is not enabled on the server yet.",
          })}
        </p>
      )}
      {view.status === "error" && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(view.message)}
        </p>
      )}
      {view.status === "ready" && (
        <>
          {view.assignments.length > 0 && (
            <ul className="flex flex-col gap-2">
              {view.assignments.map((a) => (
                <AssignmentRow
                  key={a.id}
                  assignment={a}
                  members={members}
                  done={view.done.filter((d) => d.assignmentId === a.id)}
                  now={now}
                  onRemoved={refresh}
                />
              ))}
            </ul>
          )}
          <NewAssignment classId={classId} now={now} onCreated={refresh} />
        </>
      )}
    </Card>
  );
}

function AssignmentRow({
  assignment,
  members,
  done,
  now,
  onRemoved,
}: {
  assignment: Assignment;
  members: readonly ClassMember[];
  done: readonly AssignmentDone[];
  now: number;
  onRemoved: () => void;
}) {
  const t = useT();
  const lessonName = useLessonName();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  const doneIds = new Set(done.map((d) => d.userId));
  const finished = members.filter((m) => doneIds.has(m.userId));
  const waiting = members.filter((m) => !doneIds.has(m.userId));
  const ratio = members.length === 0 ? 0 : finished.length / members.length;

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await unassign(await loadClient(), assignment.id);
      onRemoved();
    } catch (e) {
      setError(explainClassError(e));
      setBusy(false);
    }
  };

  return (
    <li className="flex flex-col gap-2 rounded-2xl border-2 border-border bg-bg p-3">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-black text-text">
            {t(homeworkGoal(assignment, lessonName))}
          </span>
          <DueDate assignment={assignment} now={now} />
        </div>
        <span className="shrink-0 text-sm font-extrabold text-text tabular-nums">
          {t({
            fr: `${String(finished.length)}/${String(members.length)} faits`,
            en: `${String(finished.length)}/${String(members.length)} done`,
          })}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={members.length}
        aria-valuenow={finished.length}
        aria-label={t({ fr: "Élèves qui l'ont fait", en: "Students done" })}
      >
        <div
          className="h-full rounded-full bg-success"
          style={{ width: `${String(Math.round(ratio * 100))}%` }}
        />
      </div>
      {members.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-bold text-subtle">
            {t({ fr: "Qui l'a fait ?", en: "Who has done it?" })}
          </summary>
          <dl className="mt-2 grid gap-1 sm:grid-cols-[auto_1fr] sm:gap-x-3">
            <dt className="font-extrabold text-success">
              {t({ fr: "Fait", en: "Done" })}
            </dt>
            <dd className="text-text">
              {finished.map((m) => m.name).join(", ") || "—"}
            </dd>
            <dt className="font-extrabold text-subtle">
              {t({ fr: "Pas encore", en: "Not yet" })}
            </dt>
            <dd className="text-text">
              {waiting.map((m) => m.name).join(", ") || "—"}
            </dd>
          </dl>
        </details>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {confirming ? (
          <>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => void remove()}
            >
              {t({ fr: "Retirer le devoir", en: "Remove the assignment" })}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t({ fr: "Annuler", en: "Cancel" })}
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            className="!px-2"
            icon={<Trash2 size={18} aria-hidden="true" />}
            onClick={() => {
              setConfirming(true);
            }}
          >
            {t({ fr: "Retirer", en: "Remove" })}
          </Button>
        )}
        {error && (
          <p role="alert" className="text-sm font-semibold text-error">
            {t(error)}
          </p>
        )}
      </div>
    </li>
  );
}

function NewAssignment({
  classId,
  now,
  onCreated,
}: {
  classId: string;
  now: number;
  onCreated: () => void;
}) {
  const t = useT();
  const id = useId();
  const layout = useLayout().id;
  const chapters = chaptersFor(layout);
  const [kind, setKind] = useState<"lesson" | "speed">("lesson");
  const [lessonId, setLessonId] = useState("");
  const [wpm, setWpm] = useState(30);
  const [accuracy, setAccuracy] = useState(95);
  const [dueOn, setDueOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  const valid =
    kind === "lesson"
      ? lessonId !== ""
      : wpm >= 5 && wpm <= 200 && accuracy >= 50 && accuracy <= 100;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const due = dueOn === "" ? null : dueOn;
      await assign(
        await loadClient(),
        classId,
        kind === "lesson"
          ? { kind, lessonId, dueOn: due }
          : { kind, targetWpm: wpm, targetAccuracy: accuracy, dueOn: due },
      );
      setLessonId("");
      setDueOn("");
      onCreated();
    } catch (e) {
      setError(explainClassError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex flex-col gap-3 rounded-3xl border-2 border-dashed border-border p-4"
    >
      <h3 className="text-base font-black text-text">
        {t({ fr: "Nouveau devoir", en: "New assignment" })}
      </h3>
      <Segmented
        label={t({ fr: "Type de devoir", en: "Assignment type" })}
        options={[
          { value: "lesson", label: t({ fr: "Une leçon", en: "A lesson" }) },
          {
            value: "speed",
            label: t({ fr: "Un objectif de vitesse", en: "A speed goal" }),
          },
        ]}
        value={kind}
        onChange={setKind}
      />
      {kind === "lesson" ? (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-lesson`} className={LABEL}>
            {t({ fr: "Leçon à réussir", en: "Lesson to pass" })}
          </label>
          <select
            id={`${id}-lesson`}
            value={lessonId}
            onChange={(e) => {
              setLessonId(e.target.value);
            }}
            className={INPUT}
          >
            <option value="">
              {t({ fr: "Choisis une leçon…", en: "Choose a lesson…" })}
            </option>
            {chapters.map((chapter, index) => (
              <optgroup
                key={chapter.id}
                label={`${String(index + 1)}. ${t(chapter.title)}`}
              >
                {chapter.lessons
                  .filter((lesson) => lesson.kind !== "guide")
                  .map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {t(lesson.name)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-wpm`} className={LABEL}>
              {t({ fr: "Vitesse (mpm)", en: "Speed (wpm)" })}
            </label>
            <input
              id={`${id}-wpm`}
              type="number"
              inputMode="numeric"
              min={5}
              max={200}
              value={wpm}
              onChange={(e) => {
                setWpm(Number(e.target.value));
              }}
              className={INPUT}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-accuracy`} className={LABEL}>
              {t({ fr: "Précision (%)", en: "Accuracy (%)" })}
            </label>
            <input
              id={`${id}-accuracy`}
              type="number"
              inputMode="numeric"
              min={50}
              max={100}
              value={accuracy}
              onChange={(e) => {
                setAccuracy(Number(e.target.value));
              }}
              className={INPUT}
            />
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-due`} className={LABEL}>
          {t({
            fr: "Pour le (facultatif)",
            en: "Due date (optional)",
          })}
        </label>
        <input
          id={`${id}-due`}
          type="date"
          min={dayKey(now)}
          value={dueOn}
          onChange={(e) => {
            setDueOn(e.target.value);
          }}
          className={INPUT}
        />
      </div>
      <Button
        type="submit"
        size="lg"
        variant="secondary"
        disabled={!valid || busy}
        icon={<Plus size={20} aria-hidden="true" />}
        className="self-start"
      >
        {t({ fr: "Donner le devoir", en: "Assign" })}
      </Button>
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(error)}
        </p>
      )}
    </form>
  );
}
