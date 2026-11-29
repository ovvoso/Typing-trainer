import { useEffect, useRef, useState } from "react";
import { themes, type Theme } from "../data/themes";

interface Props {
  current: Theme;
  onSelect: (id: string) => void;
}

export function ThemePicker({ current, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen((v) => !v);
        }}
        className="flex items-center gap-2 rounded-md bg-surface px-3 py-1.5 text-sm text-subtle transition-colors hover:text-text"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <Swatches theme={current} />
        <span>{current.name}</span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 z-10 mt-2 max-h-80 w-56 overflow-y-auto rounded-lg border border-muted bg-surface p-1 shadow-xl"
        >
          {themes.map((t) => {
            const active = t.id === current.id;
            return (
              <button
                key={t.id}
                role="option"
                aria-selected={active}
                onClick={() => {
                  onSelect(t.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? "text-accent"
                    : "text-subtle hover:bg-bg hover:text-text"
                }`}
              >
                <Swatches theme={t} />
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Swatches({ theme }: { theme: Theme }) {
  const { bg, accent, text } = theme.colors;
  return (
    <span
      className="flex h-5 w-5 items-center justify-center rounded-full"
      style={{ backgroundColor: bg, border: `1px solid ${text}33` }}
    >
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: accent }}
      />
    </span>
  );
}
