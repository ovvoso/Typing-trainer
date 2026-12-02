import { memo, useLayoutEffect, useMemo, useRef } from "react";

interface Props {
  target: string;
  input: string;
  dimmed: boolean;
}

interface Segment {
  /** Position du segment dans le texte cible. */
  start: number;
  /** Le mot suivi de son espace (sauf pour le dernier). */
  text: string;
}

/** Découpe le texte en mots (avec leur espace) pour ne re-rendre que le mot en cours. */
function toSegments(target: string): Segment[] {
  const segments: Segment[] = [];
  let start = 0;
  while (start < target.length) {
    const space = target.indexOf(" ", start);
    const end = space === -1 ? target.length : space + 1;
    segments.push({ start, text: target.slice(start, end) });
    start = end;
  }
  return segments;
}

interface WordProps {
  text: string;
  /** Partie déjà tapée de ce mot ("" si pas encore atteint). */
  typed: string;
  /** Position du curseur dans ce mot, ou -1 s'il est ailleurs. */
  caret: number;
}

/**
 * Un mot du texte. Mémoïsé : quand on tape, seul le mot en cours (et celui
 * qu'on vient de quitter) est re-rendu, quelle que soit la longueur du texte.
 */
const Word = memo(function Word({ text, typed, caret }: WordProps) {
  return (
    <span className="relative" data-current={caret >= 0 || undefined}>
      {Array.from(text, (char, i) => {
        let className = "text-subtle";
        if (i < typed.length) {
          if (typed[i] === char) className = "text-text";
          else if (char === " ")
            className = "text-error bg-error-extra rounded-sm";
          else className = "text-error";
        }
        return (
          <span key={i} className="relative">
            {i === caret && (
              <span className="caret-blink absolute -left-0.5 top-1 h-8 w-0.5 bg-accent" />
            )}
            <span className={className}>{char}</span>
          </span>
        );
      })}
    </span>
  );
});

export function TypingArea({ target, input, dimmed }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const segments = useMemo(() => toSegments(target), [target]);
  const pos = input.length;
  const atEnd = pos >= target.length;

  // Index du mot en cours : on ne fait défiler qu'au changement de mot
  // (le retour à la ligne ne peut se produire qu'entre deux mots).
  let currentIndex = segments.length;
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i];
    if (segment && segment.start <= pos) {
      currentIndex = pos < segment.start + segment.text.length ? i : i + 1;
      break;
    }
  }

  useLayoutEffect(() => {
    containerRef.current
      ?.querySelector("[data-current]")
      ?.scrollIntoView({ block: "nearest" });
  }, [currentIndex]);

  return (
    <div
      ref={containerRef}
      data-testid="typing-text"
      className={`relative max-h-[4.9em] w-full overflow-hidden font-mono text-2xl leading-relaxed tracking-wide transition-opacity sm:text-3xl ${
        dimmed ? "opacity-70" : "opacity-100"
      }`}
    >
      {segments.map(({ start, text }) => {
        const offset = pos - start;
        const typed =
          offset <= 0 ? "" : input.slice(start, start + text.length);
        const caret = offset >= 0 && offset < text.length ? offset : -1;
        return <Word key={start} text={text} typed={typed} caret={caret} />;
      })}
      {/* Caret en fin de texte */}
      {atEnd && (
        <span
          data-current
          className="caret-blink inline-block h-8 w-0.5 -mb-1 bg-accent"
        />
      )}
    </div>
  );
}
