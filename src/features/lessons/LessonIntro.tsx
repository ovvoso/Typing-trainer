import { useMemo } from "react";
import { ArrowLeft, Play, Target } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import type { Heatmap } from "../keyboard/heatmap";
import {
  FINGER_LABELS,
  keyName,
  pressLabel,
  shiftSide,
  strokeFor,
  type KeyStroke,
} from "../keyboard/layout";
import { FINGER_COLORS } from "../keyboard/fingerColors";
import { useLayout } from "../keyboard/LayoutContext";
import { VirtualKeyboard } from "../keyboard/VirtualKeyboard";
import { Kbd } from "../typing/TypingFooter";
import { PASS_ACCURACY, type Lesson } from "./catalog";

interface Props {
  lesson: Lesson;
  /** « Chapitre 2 · La rangée du haut ». */
  chapterLabel: string;
  heatmap: Heatmap;
  onStart: () => void;
  onClose: () => void;
}

/** Comment obtenir le caractère : touches à combiner. */
function howTo(stroke: KeyStroke): string | null {
  if (stroke.dead) {
    const letter = stroke.altGr
      ? `AltGr + ${keyName(stroke.key)}`
      : stroke.shift
        ? `Maj + ${keyName(stroke.key)}`
        : keyName(stroke.key);
    return `${pressLabel(stroke.dead)} puis ${letter}`;
  }
  if (stroke.altGr) return `AltGr + ${keyName(stroke.key)}`;
  if (stroke.shift) return `Maj ${shiftSide(stroke.key.finger)} + touche`;
  return null;
}

/**
 * Présentation avant la leçon : les nouvelles touches (doigt à utiliser,
 * combinaison éventuelle, position sur le clavier) et la règle de validation
 * des contrôles.
 */
export function LessonIntro({
  lesson,
  chapterLabel,
  heatmap,
  onStart,
  onClose,
}: Props) {
  const layout = useLayout();
  const keys = useMemo(
    () =>
      Array.from(new Set(lesson.newKeys)).flatMap((char) => {
        const stroke = strokeFor(char, layout);
        return stroke ? [{ char, stroke }] : [];
      }),
    [lesson.newKeys, layout],
  );
  const highlight = useMemo(
    () =>
      new Set(
        keys.flatMap(({ stroke }) =>
          stroke.dead ? [stroke.key.id, stroke.dead.key.id] : [stroke.key.id],
        ),
      ),
    [keys],
  );

  return (
    <section
      aria-labelledby="lesson-intro-title"
      className="flex flex-col items-center gap-8 text-center"
    >
      <div className="flex w-full items-center">
        <Button
          variant="ghost"
          onClick={onClose}
          aria-label="Retour à la carte"
          className="!px-2"
          icon={<ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />}
        />
      </div>

      <header className="flex flex-col gap-1">
        <span className="text-sm font-extrabold tracking-wider text-subtle uppercase">
          {chapterLabel}
        </span>
        <h1
          id="lesson-intro-title"
          className="text-3xl font-black text-text sm:text-4xl"
        >
          {lesson.name}
        </h1>
      </header>

      {keys.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {keys.map(({ char, stroke }, i) => {
            const combo = howTo(stroke);
            return (
              <li
                key={char}
                className="flex w-32 animate-pop flex-col items-center gap-3"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <span
                  className="flex size-20 items-center justify-center rounded-2xl border-2 border-b-8 border-border bg-surface font-mono text-4xl font-black text-text"
                  style={{
                    borderBottomColor: FINGER_COLORS[stroke.key.finger],
                  }}
                >
                  {char}
                </span>
                <span className="flex flex-col text-sm leading-tight">
                  <span className="font-extrabold text-text">
                    {FINGER_LABELS[stroke.key.finger]}
                  </span>
                  {combo && (
                    <span className="font-semibold text-subtle">{combo}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {keys.length > 0 && (
        <div className="hidden w-full sm:block">
          <VirtualKeyboard
            nextChar={null}
            heatmap={heatmap}
            highlight={highlight}
          />
        </div>
      )}

      {lesson.minWpm !== undefined && (
        <p className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface px-5 py-4 text-left font-bold text-text">
          <Target
            size={28}
            aria-hidden="true"
            className="shrink-0 text-error"
          />
          <span>
            Pour valider : {PASS_ACCURACY} % de précision et {lesson.minWpm}{" "}
            mots par minute.
          </span>
        </p>
      )}

      <div className="flex flex-col items-center gap-3">
        <Button
          size="lg"
          onClick={onStart}
          icon={<Play size={20} aria-hidden="true" />}
          // L'écran sert à lancer la leçon : le bouton reçoit le focus.
          autoFocus
        >
          C'est parti
        </Button>
        <span className="hidden text-sm text-subtle sm:block">
          ou <Kbd>Entrée</Kbd>
        </span>
      </div>
    </section>
  );
}
