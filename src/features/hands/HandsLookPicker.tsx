import { useT } from "../../shared/i18n";
import {
  HAND_TYPE_IDS,
  HAND_TYPES,
  SKIN_IDS,
  SKINS,
  type HandsLook,
} from "./look";

interface Props {
  value: HandsLook;
  onChange: (look: HandsLook) => void;
  /** Grand format (accueil) ou compact (sous le clavier). */
  large?: boolean;
}

/** Choix des mains dessinées : homme ou femme, et couleur de peau. */
export function HandsLookPicker({ value, onChange, large = false }: Props) {
  const t = useT();
  return (
    <div
      className={`flex flex-wrap items-center justify-center ${large ? "gap-5" : "gap-4"}`}
    >
      <div
        role="radiogroup"
        aria-label={t({ fr: "Je suis", en: "I am" })}
        className="flex rounded-2xl border-2 border-border bg-surface p-1"
      >
        {HAND_TYPE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === value.type}
            onClick={() => {
              onChange({ ...value, type: id });
            }}
            className={`rounded-xl font-extrabold transition-colors ${
              large ? "px-5 py-3 text-lg" : "px-3 py-1.5 text-sm"
            } ${
              id === value.type
                ? "bg-accent text-on-accent"
                : "text-subtle hover:text-text"
            }`}
          >
            {t(HAND_TYPES[id].label)}
          </button>
        ))}
      </div>
      <div
        role="radiogroup"
        aria-label={t({ fr: "Couleur des mains", en: "Hand color" })}
        className="flex items-center gap-2"
      >
        {SKIN_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === value.skin}
            aria-label={t(SKINS[id].label)}
            title={t(SKINS[id].label)}
            onClick={() => {
              onChange({ ...value, skin: id });
            }}
            className={`rounded-full border-2 transition-transform hover:scale-110 ${
              large ? "size-10" : "size-8"
            } ${
              id === value.skin
                ? "border-accent ring-2 ring-accent"
                : "border-border"
            }`}
            style={{ backgroundColor: SKINS[id].base }}
          />
        ))}
      </div>
    </div>
  );
}
