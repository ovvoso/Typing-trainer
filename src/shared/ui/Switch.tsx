interface Props {
  checked: boolean;
  onChange: () => void;
  label: string;
}

/** Interrupteur on/off accessible (rôle `switch`). */
export function Switch({ checked, onChange, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${
        checked ? "bg-accent" : "bg-border"
      }`}
    >
      <span
        className={`absolute top-1 left-1 h-6 w-6 rounded-full shadow transition-transform ${
          checked ? "translate-x-6 bg-on-accent" : "bg-subtle"
        }`}
      />
    </button>
  );
}
