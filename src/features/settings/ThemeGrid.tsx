import { Check } from "lucide-react";
import { themes, type Theme } from "./themes";
import { useT } from "../../shared/i18n";

interface Props {
  current: Theme;
  onSelect: (id: string) => void;
}

/** Aperçu de chaque thème : fond, carte et couleur d'accent. */
export function ThemeGrid({ current, onSelect }: Props) {
  const tr = useT();
  return (
    <div
      role="radiogroup"
      aria-label={tr({ fr: "Thème", en: "Theme" })}
      className="grid grid-cols-3 gap-3 sm:grid-cols-5"
    >
      {themes.map((t) => {
        const active = t.id === current.id;
        const { bg, surface, accent, onAccent, text } = t.colors;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => {
              onSelect(t.id);
            }}
            className="group flex flex-col items-center gap-2"
          >
            <span
              aria-hidden="true"
              className={`relative flex h-16 w-full items-end gap-1 overflow-hidden rounded-2xl border-2 p-2 transition-colors ${
                active
                  ? "border-accent"
                  : "border-border group-hover:border-subtle"
              }`}
              style={{ backgroundColor: bg }}
            >
              <span
                className="h-6 flex-1 rounded-lg"
                style={{ backgroundColor: surface }}
              />
              <span
                className="flex h-6 w-6 items-center justify-center rounded-lg"
                style={{ backgroundColor: accent, color: onAccent }}
              >
                {active && <Check size={16} strokeWidth={3} />}
              </span>
              <span
                className="absolute top-2 left-2 h-1.5 w-8 rounded-full"
                style={{ backgroundColor: text }}
              />
            </span>
            <span
              className={`text-sm font-bold ${active ? "text-accent-ink" : "text-subtle"}`}
            >
              {t.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
