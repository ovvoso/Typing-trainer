import { useEffect, useRef } from "react";

interface Props {
  target: string;
  input: string;
  dimmed: boolean;
}

export function TypingArea({ target, input, dimmed }: Props) {
  const caretRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: "nearest" });
  }, [input.length]);

  return (
    <div
      className={`relative max-h-40 overflow-hidden text-3xl leading-relaxed tracking-wide transition-opacity ${
        dimmed ? "opacity-40" : "opacity-100"
      }`}
    >
      {target.split("").map((char, i) => {
        const typed = i < input.length ? input[i] : null;
        const isCaret = i === input.length;

        let color = "text-subtle";
        let bg = "";
        if (typed !== null) {
          if (typed === char) {
            color = "text-text";
          } else {
            color = "text-error";
            if (char === " ") bg = "bg-error-extra rounded-sm";
          }
        }

        return (
          <span key={i} className="relative">
            {isCaret && (
              <span
                ref={caretRef}
                className="caret-blink absolute -left-0.5 top-1 h-8 w-0.5 bg-accent"
              />
            )}
            <span className={`${color} ${bg}`}>{char}</span>
          </span>
        );
      })}
      {/* Caret en fin de texte */}
      {input.length >= target.length && (
        <span
          ref={caretRef}
          className="caret-blink inline-block h-8 w-0.5 -mb-1 bg-accent"
        />
      )}
    </div>
  );
}
