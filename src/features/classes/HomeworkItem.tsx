import { CheckCircle2, CircleDashed, Gauge, GraduationCap } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { INTL_LOCALES, useLocale, useT } from "../../shared/i18n";
import { isOverdue, type Assignment } from "./classes";
import { homeworkGoal, useLessonName } from "./homeworkText";

function dateOf(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** « Pour le ven. 19 déc. », en rouge s'il est en retard. */
export function DueDate({
  assignment,
  now,
  done = false,
}: {
  assignment: Assignment;
  now: number;
  done?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  if (assignment.dueOn === null) return null;
  const date = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(dateOf(assignment.dueOn));
  const late = !done && isOverdue(assignment, now);
  return (
    <span
      className={`text-xs font-extrabold ${late ? "text-error" : "text-subtle"}`}
    >
      {late
        ? t({ fr: `En retard (pour le ${date})`, en: `Late (due ${date})` })
        : t({ fr: `Pour le ${date}`, en: `Due ${date}` })}
    </span>
  );
}

/** Un devoir de l'élève : objectif, échéance, et le bouton pour le faire. */
export function HomeworkRow({
  assignment,
  done,
  now,
  className,
}: {
  assignment: Assignment;
  done: boolean;
  now: number;
  /** Nom de la classe, si l'élève en suit plusieurs. */
  className?: string;
}) {
  const t = useT();
  const lessonName = useLessonName();
  const Icon = assignment.kind === "lesson" ? GraduationCap : Gauge;
  const href =
    assignment.kind === "lesson" && assignment.lessonId
      ? hrefFor("lessons", assignment.lessonId)
      : hrefFor("practice");
  return (
    <li className="flex items-center gap-3 rounded-2xl border-2 border-border bg-bg p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-info/15 text-info-ink">
        <Icon size={22} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-black text-text">
          {t(homeworkGoal(assignment, lessonName))}
        </span>
        <span className="flex flex-wrap items-center gap-x-3">
          {className && (
            <span className="truncate text-xs font-bold text-subtle">
              {className}
            </span>
          )}
          <DueDate assignment={assignment} now={now} done={done} />
        </span>
      </span>
      {done ? (
        <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-success">
          <CheckCircle2 size={20} aria-hidden="true" />
          {t({ fr: "Fait", en: "Done" })}
        </span>
      ) : (
        <a
          href={href}
          className="press flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-info px-3 text-sm font-extrabold tracking-wide text-on-bright uppercase [--press:color-mix(in_oklab,var(--color-info),black_30%)]"
        >
          <CircleDashed size={16} aria-hidden="true" />
          {t({ fr: "Faire", en: "Do it" })}
        </a>
      )}
    </li>
  );
}
