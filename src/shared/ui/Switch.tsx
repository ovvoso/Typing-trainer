interface Props {
  checked: boolean;
  onChange: () => void;
  label: string;
}

/** Interrupteur on/off accessible (rôle `switch`). */
export function Switch({ checked, onChange, label }: Props) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-accent" : "bg-muted"
      }`}
    >
      <span
        className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-bg transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}
