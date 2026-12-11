import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { useT, type Text } from "../../shared/i18n";
import { passwordProblem, type AuthResult } from "./auth";
import { PasswordInput } from "./PasswordInput";

interface Props {
  /** Enregistre le nouveau mot de passe (après vérification de l'actuel). */
  onSubmit: (password: string, current?: string) => Promise<AuthResult>;
  /** Demande le mot de passe actuel (changement depuis le profil). */
  askCurrent: boolean;
  onDone: () => void;
  onCancel?: () => void;
  id: string;
}

/** Choix d'un nouveau mot de passe, saisi deux fois. */
export function NewPasswordForm({
  onSubmit,
  askCurrent,
  onDone,
  onCancel,
  id,
}: Props) {
  const t = useT();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (askCurrent && current === "") {
      setError({
        fr: "Entre ton mot de passe actuel.",
        en: "Enter your current password.",
      });
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError({
        fr: "Les deux mots de passe ne sont pas identiques.",
        en: "The two passwords do not match.",
      });
      return;
    }
    setBusy(true);
    setError(null);
    const result = await onSubmit(password, askCurrent ? current : undefined);
    setBusy(false);
    if (result.status === "error") setError(result.message);
    else onDone();
  };

  return (
    <form
      onSubmit={(e) => {
        void submit(e);
      }}
      noValidate
      className="flex flex-col gap-4 text-left"
    >
      {askCurrent && (
        <PasswordInput
          id={`${id}-current`}
          label={t({ fr: "Mot de passe actuel", en: "Current password" })}
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
        />
      )}
      <PasswordInput
        id={`${id}-new`}
        label={t({ fr: "Nouveau mot de passe", en: "New password" })}
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        hint={t({
          fr: "8 caractères au moins, avec des lettres et des chiffres.",
          en: "At least 8 characters, with letters and digits.",
        })}
      />
      <PasswordInput
        id={`${id}-confirm`}
        label={t({
          fr: "Confirme le nouveau mot de passe",
          en: "Confirm the new password",
        })}
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
      />
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(error)}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          disabled={busy}
          icon={<Check size={18} aria-hidden="true" />}
        >
          {busy
            ? t({ fr: "Enregistrement…", en: "Saving…" })
            : t({ fr: "Enregistrer", en: "Save" })}
        </Button>
        {onCancel && (
          <Button variant="ghost" disabled={busy} onClick={onCancel}>
            {t({ fr: "Annuler", en: "Cancel" })}
          </Button>
        )}
      </div>
    </form>
  );
}
