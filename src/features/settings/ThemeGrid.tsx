import { themes, type Theme } from "./themes";

interface Props {
  current: Theme;
  onSelect: (id: string) => void;
}

/** Aperçu de chaque thème : fond, texte et couleur d'accent. */
export function ThemeGrid({ current, onSelect }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Thème"
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      {themes.map((t) => {
        const active = t.id === current.id;
        const { bg, text, accent, subtle } = t.colors;
        return (
          <button
            key={t.id}
            role="radio"
            aria-checked={active}
            onClick={() => {
              onSelect(t.id);
            }}
            className={`flex flex-col gap-2 rounded-lg p-3 text-left text-sm ring-2 transition-shadow ${
              active ? "ring-accent" : "ring-transparent hover:ring-muted"
            }`}
            style={{ backgroundColor: bg }}
          >
            <span style={{ color: text }}>{t.name}</span>
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span
                className="h-2 w-8 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span
                className="h-2 w-5 rounded-full"
                style={{ backgroundColor: text }}
              />
              <span
                className="h-2 w-3 rounded-full"
                style={{ backgroundColor: subtle }}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}
