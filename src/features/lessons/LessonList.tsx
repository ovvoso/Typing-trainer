import { Check, Lock } from "lucide-react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { lessons, PASS_ACCURACY, type Lesson } from "./catalog";
import { isUnlocked, type LessonProgress } from "./progress";

interface Props {
  progress: LessonProgress;
  onSelect: (lesson: Lesson) => void;
}

export function LessonList({ progress, onSelect }: Props) {
  const passed = lessons.filter((l) => progress[l.id]?.passed).length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Leçons"
        description={`Valide chaque leçon avec ${PASS_ACCURACY} % de précision pour débloquer la suivante.`}
        aside={
          <div className="flex min-w-44 flex-col gap-2">
            <span className="text-sm font-bold text-subtle">
              <span className="text-accent-ink">{passed}</span> /{" "}
              {lessons.length} validées
            </span>
            <span className="h-3 overflow-hidden rounded-full bg-border">
              <span
                className="block h-full rounded-full bg-accent transition-[width]"
                style={{ width: `${(passed / lessons.length) * 100}%` }}
              />
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson, i) => {
          const unlocked = isUnlocked(i, progress);
          const stat = progress[lesson.id];
          return (
            <button
              key={lesson.id}
              type="button"
              disabled={!unlocked}
              onClick={() => {
                onSelect(lesson);
              }}
              className={`press flex flex-col gap-2 rounded-3xl border-2 border-border bg-surface p-5 text-left ${
                unlocked
                  ? "hover:border-accent/60"
                  : "cursor-not-allowed opacity-60"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold tracking-wide text-subtle uppercase">
                  Leçon {i + 1}
                </span>
                {stat?.passed ? (
                  <Check
                    size={22}
                    strokeWidth={3}
                    className="text-success"
                    aria-label="Validée"
                  />
                ) : !unlocked ? (
                  <Lock
                    size={20}
                    className="text-subtle"
                    aria-label="Verrouillée"
                  />
                ) : null}
              </div>

              <span className="text-lg font-extrabold text-text">
                {lesson.name}
              </span>

              <code className="truncate font-mono text-sm text-subtle">
                {lesson.useWords
                  ? "mots complets"
                  : lesson.keys.split("").join(" ")}
              </code>

              {stat && (
                <span className="text-sm font-semibold text-subtle">
                  Record : {stat.bestWpm} mpm · {stat.bestAcc} %
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
