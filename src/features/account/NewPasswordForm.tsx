import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Button } from "../../shared/ui/Button";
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
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (askCurrent && current === "") {
      setError("Entre ton mot de passe actuel.");
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError("Les deux mots de passe ne sont pas identiques.");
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
          label="Mot de passe actuel"
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
        />
      )}
      <PasswordInput
        id={`${id}-new`}
        label="Nouveau mot de passe"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        hint="8 caractères au moins, avec des lettres et des chiffres."
      />
      <PasswordInput
        id={`${id}-confirm`}
        label="Confirme le nouveau mot de passe"
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
      />
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          disabled={busy}
          icon={<Check size={18} aria-hidden="true" />}
        >
          {busy ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {onCancel && (
          <Button variant="ghost" disabled={busy} onClick={onCancel}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  );
}
