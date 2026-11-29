import { lessons, type Lesson } from "../data/lessons";
import { isUnlocked, type LessonProgress } from "../lib/lessons";

interface Props {
  progress: LessonProgress;
  onSelect: (lesson: Lesson) => void;
}

export function LessonList({ progress, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg text-subtle">
        leçons progressives —{" "}
        <span className="text-xs">
          valide une leçon (≥ 90% de précision) pour débloquer la suivante
        </span>
      </h2>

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
