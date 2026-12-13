import { useMemo } from "react";
import { ArrowLeft, Play, Target } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import type { Heatmap } from "../keyboard/heatmap";
import {
  FINGER_LABELS,
  keyName,
  pressLabel,
  SHIFT,
  shiftLabel,
  strokeFor,
  type KeyStroke,
} from "../keyboard/layout";
import { FINGER_COLORS } from "../keyboard/fingerColors";
import { useLayout } from "../keyboard/LayoutContext";
import { VirtualKeyboard } from "../keyboard/VirtualKeyboard";
import { Kbd } from "../typing/TypingFooter";
import { passAccuracy, type Lesson } from "./catalog";
import { useLocale, useT, type Locale } from "../../shared/i18n";

interface Props {
  lesson: Lesson;
  /** « Chapitre 2 · La rangée du haut ». */
  chapterLabel: string;
  heatmap: Heatmap;
  onStart: () => void;
  onClose: () => void;
}

/** Comment obtenir le caractère : touches à combiner. */
function howTo(stroke: KeyStroke, locale: Locale): string | null {
  const key = keyName(stroke.key, locale);
  if (stroke.dead) {
    const letter = stroke.altGr
      ? `AltGr + ${key}`
      : stroke.shift
        ? `${SHIFT[locale]} + ${key}`
        : key;
    const then = locale === "en" ? "then" : "puis";
    return `${pressLabel(stroke.dead, locale)} ${then} ${letter}`;
  }
  if (stroke.altGr) return `AltGr + ${key}`;
  if (stroke.shift) {
    const shift = shiftLabel(stroke.key.finger, locale);
    return locale === "en" ? `${shift} + key` : `${shift} + touche`;
  }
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
  const t = useT();
  const locale = useLocale();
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
          aria-label={t({ fr: "Retour à la carte", en: "Back to the map" })}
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
          {t(lesson.name)}
        </h1>
      </header>

      {keys.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {keys.map(({ char, stroke }, i) => {
            const combo = howTo(stroke, locale);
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
                    {t(FINGER_LABELS[stroke.key.finger])}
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
            {t({
              fr: `Pour valider : ${String(passAccuracy(lesson))} % de précision et ${String(lesson.minWpm)} mots par minute.`,
              en: `To pass: ${String(passAccuracy(lesson))}% accuracy and ${String(lesson.minWpm)} words per minute.`,
            })}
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
          {t({ fr: "C'est parti", en: "Let's go" })}
        </Button>
        <span className="hidden text-sm text-subtle sm:block">
          {t({ fr: "ou", en: "or" })}{" "}
          <Kbd>{t({ fr: "Entrée", en: "Enter" })}</Kbd>
        </span>
      </div>
    </section>
  );
}
