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
        description={`Apprends le clavier rangée par rangée. Valide une leçon avec au moins ${PASS_ACCURACY} % de précision pour débloquer la suivante.`}
        aside={
          <div className="flex min-w-40 flex-col gap-1.5 text-xs text-subtle">
            <span>
              <span className="text-accent">{passed}</span>/{lessons.length}{" "}
              validées
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-surface">
              <span
                className="block h-full rounded-full bg-accent transition-[width]"
                style={{ width: `${(passed / lessons.length) * 100}%` }}
              />
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson, i) => {
          const unlocked = isUnlocked(i, progress);
          const stat = progress[lesson.id];
          return (
            <button
              key={lesson.id}
              disabled={!unlocked}
              onClick={() => {
                onSelect(lesson);
              }}
              className={`flex flex-col gap-2 rounded-lg border p-4 text-left transition-colors ${
                unlocked
                  ? "border-muted bg-surface hover:border-accent"
                  : "cursor-not-allowed border-muted/40 bg-surface/40 opacity-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-subtle">leçon {i + 1}</span>
                {stat?.passed ? (
                  <span className="text-accent" title="validée">
                    ✓
                  </span>
                ) : !unlocked ? (
                  <span className="text-xs text-subtle" title="verrouillée">
                    verrouillée
                  </span>
                ) : null}
              </div>

              <span className="text-text">{lesson.name}</span>

              <code className="truncate text-sm text-subtle">
                {lesson.useWords
                  ? "mots complets"
                  : lesson.keys.split("").join(" ")}
              </code>

              {stat && (
                <span className="text-xs text-subtle">
                  record : {stat.bestWpm} wpm · {stat.bestAcc}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
