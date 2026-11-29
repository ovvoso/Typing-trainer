import type { ReactNode } from "react";
import type { Mode } from "./engine";
import type { Lang } from "./generate";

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
}: Props) {
  const options = mode === "time" ? TIME_OPTIONS : WORD_OPTIONS;

  return (
    <div className="flex max-w-full flex-wrap items-end justify-center gap-x-5 gap-y-3 rounded-xl bg-surface px-4 py-3 text-sm">
      <Group label="langue">
        <Segment
          active={lang === "fr"}
          onClick={() => {
            onSetLang("fr");
          }}
          label="fr"
        />
        <Segment
          active={lang === "en"}
          onClick={() => {
            onSetLang("en");
          }}
          label="en"
        />
      </Group>

      <Group label="options">
        <Segment
          active={punctuation}
          onClick={onTogglePunctuation}
          label="ponctuation"
        />
        {lang === "fr" && (
          <Segment active={accents} onClick={onToggleAccents} label="accents" />
        )}
        <Segment active={numbers} onClick={onToggleNumbers} label="chiffres" />
        <Segment
          active={weakKeys}
          onClick={onToggleWeakKeys}
          label="touches faibles"
          title="Choisit plus souvent des mots avec les touches que tu rates le plus"
        />
      </Group>

      <Group label="mode">
        <Segment
          active={mode === "time"}
          onClick={() => {
            onChange("time", 30);
          }}
          label="temps"
        />
        <Segment
          active={mode === "words"}
          onClick={() => {
            onChange("words", 25);
          }}
          label="mots"
        />
      </Group>

      <Group label={mode === "time" ? "secondes" : "mots"}>
        {options.map((opt) => (
          <Segment
            key={opt}
            active={amount === opt}
            onClick={() => {
              onChange(mode, opt);
            }}
            label={String(opt)}
          />
        ))}
      </Group>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1">
      <span className="px-2 text-[11px] tracking-wide text-subtle uppercase">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-0.5">{children}</div>
    </div>
  );
}

function Segment({
  active,
  onClick,
  label,
  title,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`whitespace-nowrap rounded px-2 py-1 transition-colors ${
        active ? "text-accent" : "text-subtle hover:text-text"
      }`}
    >
      {label}
    </button>
  );
}
