import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { PASSWORD_MAX_LENGTH } from "./auth";
import { INPUT, LABEL } from "./fields";
import { useT } from "../../shared/i18n";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** `new-password` : le gestionnaire de mots de passe en propose un. */
  autoComplete: "current-password" | "new-password";
  hint?: string;
}

/** Champ de mot de passe, avec un bouton pour l'afficher en clair. */
export function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: Props) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          maxLength={PASSWORD_MAX_LENGTH}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
          }}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`${INPUT} pr-14`}
        />
        <button
          type="button"
          onClick={() => {
            setVisible((v) => !v);
          }}
          aria-label={
            visible
              ? t({ fr: "Masquer le mot de passe", en: "Hide password" })
              : t({ fr: "Afficher le mot de passe", en: "Show password" })
          }
          aria-pressed={visible}
          className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-subtle hover:text-text"
        >
          {visible ? (
            <EyeOff size={20} aria-hidden="true" />
          ) : (
            <Eye size={20} aria-hidden="true" />
          )}
        </button>
      </div>
      {hint && (
        <span id={`${id}-hint`} className="text-sm text-subtle">
          {hint}
        </span>
      )}
    </div>
  );
}
