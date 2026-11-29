interface Props {
  label: string;
  value: string | number;
  highlight?: boolean;
}

/** Chiffre clé avec son libellé. */
export function Stat({ label, value, highlight }: Props) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-subtle">{label}</span>
      <span
        className={`text-2xl tabular-nums ${highlight ? "text-accent" : "text-text"}`}
      >
        {value}
      </span>
    </div>
  );
}
