import type { ReactNode } from "react";
import { Clock, Crosshair, Ghost, Hash, Quote, WholeWord } from "lucide-react";
import { Segmented } from "../../shared/ui/Segmented";
import type { Mode } from "./engine";
import type { Lang } from "./generate";
import { useT } from "../../shared/i18n";

interface Props {
  mode: Mode;
  amount: number;
  lang: Lang;
  punctuation: boolean;
  accents: boolean;
  numbers: boolean;
  onChange: (mode: Mode, amount: number) => void;
  onSetLang: (lang: Lang) => void;
  onTogglePunctuation: () => void;
  onToggleAccents: () => void;
  onToggleNumbers: () => void;
  weakKeys: boolean;
  onToggleWeakKeys: () => void;
  ghost: boolean;
  onToggleGhost: () => void;
}

const TIME_OPTIONS = [15, 30, 60, 120];
const WORD_OPTIONS = [10, 25, 50, 100];

export function Toolbar({
  mode,
  amount,
  lang,
  punctuation,
  accents,
  numbers,
  onChange,
  onSetLang,
  onTogglePunctuation,
  onToggleAccents,
  onToggleNumbers,
  weakKeys,
  onToggleWeakKeys,
  ghost,
  onToggleGhost,
}: Props) {
  const t = useT();
  const options = mode === "time" ? TIME_OPTIONS : WORD_OPTIONS;

  return (
    <div className="flex w-full flex-col gap-3 rounded-3xl border-2 border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
      <Segmented
        label="Mode"
        value={mode}
        onChange={(next) => {
          onChange(next, next === "time" ? 30 : 25);
        }}
        options={[
          {
            value: "time",
            label: (
              <>
                <Clock size={18} aria-hidden="true" />{" "}
                {t({ fr: "Temps", en: "Time" })}
              </>
            ),
          },
          {
            value: "words",
            label: (
              <>
                <WholeWord size={18} aria-hidden="true" />{" "}
                {t({ fr: "Mots", en: "Words" })}
              </>
            ),
          },
        ]}
      />
      <Segmented
        label={
          mode === "time"
            ? t({ fr: "Durée en secondes", en: "Duration in seconds" })
            : t({ fr: "Nombre de mots", en: "Number of words" })
        }
        value={amount}
        onChange={(next) => {
          onChange(mode, next);
        }}
        options={options.map((opt) => ({
          value: opt,
          label: mode === "time" ? `${opt}s` : String(opt),
        }))}
      />
      <Segmented
        label={t({ fr: "Langue", en: "Language" })}
        value={lang}
        onChange={onSetLang}
        options={[
          {
            value: "fr",
            label: "FR",
            ariaLabel: t({ fr: "Français", en: "French" }),
          },
          {
            value: "en",
            label: "EN",
            ariaLabel: t({ fr: "Anglais", en: "English" }),
          },
        ]}
      />
      <div
        role="group"
        aria-label="Options"
        className="flex flex-wrap justify-center gap-2"
      >
        <Toggle
          active={punctuation}
          onClick={onTogglePunctuation}
          icon={<Quote size={18} aria-hidden="true" />}
          label={t({ fr: "Ponctuation", en: "Punctuation" })}
        />
        {lang === "fr" && (
          <Toggle
            active={accents}
            onClick={onToggleAccents}
            icon={
              <span
                aria-hidden="true"
                className="w-[18px] text-center font-black"
              >
                é
              </span>
            }
            label="Accents"
          />
        )}
        <Toggle
          active={numbers}
          onClick={onToggleNumbers}
          icon={<Hash size={18} aria-hidden="true" />}
          label={t({ fr: "Chiffres", en: "Numbers" })}
        />
        <Toggle
          active={weakKeys}
          onClick={onToggleWeakKeys}
          icon={<Crosshair size={18} aria-hidden="true" />}
          label={t({ fr: "Touches faibles", en: "Weak keys" })}
          title={t({
            fr: "Choisit plus souvent les touches que tu rates le plus",
            en: "Picks the keys you miss most more often",
          })}
        />
        <Toggle
          active={ghost}
          onClick={onToggleGhost}
          icon={<Ghost size={18} aria-hidden="true" />}
          label={t({ fr: "Fantôme", en: "Ghost" })}
          title={t({
            fr: "Fais la course contre ton record dans ce mode",
            en: "Race against your record in this mode",
          })}
        />
      </div>
    </div>
  );
}

/** Option activable (bouton à bascule). */
function Toggle({
  active,
  onClick,
  icon,
  label,
  title,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? label}
      aria-pressed={active}
      className={`flex min-h-10 items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-bold whitespace-nowrap transition-colors ${
        active
          ? "border-accent/60 bg-accent/10 text-accent-ink"
          : "border-border text-subtle hover:text-text"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
