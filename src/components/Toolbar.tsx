import type { Mode } from "../hooks/useTypingEngine";
import type { Lang } from "../lib/generate";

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
}: Props) {
  const options = mode === "time" ? TIME_OPTIONS : WORD_OPTIONS;

  return (
    <div className="flex items-center gap-2 rounded-lg bg-surface px-4 py-2 text-sm">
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

      <span className="mx-1 h-5 w-px bg-muted" />

      <Segment
        active={punctuation}
        onClick={onTogglePunctuation}
        label="ponctuation"
      />
      {lang === "fr" && (
        <Segment active={accents} onClick={onToggleAccents} label="accents" />
      )}
      <Segment active={numbers} onClick={onToggleNumbers} label="chiffres" />

      <span className="mx-1 h-5 w-px bg-muted" />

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

      <span className="mx-1 h-5 w-px bg-muted" />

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
    </div>
  );
}

function Segment({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded px-2 py-1 transition-colors ${
        active ? "text-accent" : "text-subtle hover:text-text"
      }`}
    >
      {label}
    </button>
  );
}
