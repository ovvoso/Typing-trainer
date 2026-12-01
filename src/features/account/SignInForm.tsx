import { useState, type FormEvent } from "react";
import { Mail, MailCheck } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { isEmail, isOtpCode } from "./config";
import { cleanName, NAME_MAX_LENGTH } from "./profile";

const INPUT =
  "min-h-12 w-full rounded-2xl border-2 border-border bg-bg px-4 text-base text-text outline-none placeholder:text-subtle focus:border-accent";
const LABEL = "text-sm font-extrabold text-text";

interface Props {
  sendCode: (email: string, name?: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  /** `create` : demande aussi le nom affiché du nouveau profil. */
  mode?: "create" | "signin";
  /** Préfixe des identifiants de champs (plusieurs formulaires par page). */
  id?: string;
}

/**
 * Connexion sans mot de passe : l'e-mail reçoit un lien de connexion. Crée
 * le compte s'il n'existe pas encore ; sinon retrouve ses données.
 */
export function SignInForm({
  sendCode,
  verifyCode,
  mode = "signin",
  id = "account",
}: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "sent">("email");
  // Le modèle d'e-mail par défaut ne contient qu'un lien : le champ du code
  // n'apparaît qu'à la demande.
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const creating = mode === "create";

  const submitEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (creating && cleanName(name) === "") {
      setError("Choisis un nom ou un pseudo.");
      return;
    }
    if (!isEmail(email)) {
      setError("Adresse e-mail invalide.");
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await sendCode(email, creating ? name : undefined);
    setBusy(false);
    if (failure) setError(failure);
    else setStep("sent");
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!isOtpCode(code)) {
      setError("Le code contient seulement des chiffres (6 au moins).");
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await verifyCode(email, code);
    setBusy(false);
    if (failure) setError(failure);
  };

  return (
    <div className="flex flex-col gap-4">
      {step === "email" ? (
        <form
          onSubmit={(e) => {
            void submitEmail(e);
          }}
          noValidate
          className="flex flex-col gap-4"
        >
          {creating && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-name`} className={LABEL}>
                Ton nom ou pseudo
              </label>
              <input
                id={`${id}-name`}
                autoComplete="nickname"
                maxLength={NAME_MAX_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
                className={INPUT}
              />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-email`} className={LABEL}>
              Ton adresse e-mail
            </label>
            <input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
              className={INPUT}
            />
          </div>
          <Button
            type="submit"
            size="lg"
            block
            disabled={busy}
            icon={<Mail size={20} aria-hidden="true" />}
          >
            {busy
              ? "Envoi…"
              : creating
                ? "Créer mon profil"
                : "Recevoir le lien"}
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-2xl border-2 border-success/50 bg-success/10 p-4">
            <MailCheck
              size={28}
              aria-hidden="true"
              className="shrink-0 text-success"
            />
            <p className="text-base text-text">
              E-mail envoyé à <span className="font-bold">{email}</span>.
              Ouvre-le et clique sur le lien : tu arrives connecté sur ton
              profil. Pense à regarder dans les spams.
            </p>
          </div>
          {showCode ? (
            <form
              onSubmit={(e) => {
                void submitCode(e);
              }}
              className="flex flex-wrap gap-3"
            >
              <label htmlFor={`${id}-code`} className="sr-only">
                Code reçu par e-mail
              </label>
              <input
                id={`${id}-code`}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Code"
                maxLength={10}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ""));
                }}
                className={`${INPUT} !w-40 font-mono tracking-widest`}
              />
              <Button type="submit" disabled={busy}>
                {busy ? "Vérification…" : "Valider le code"}
              </Button>
            </form>
          ) : null}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-subtle">
            {!showCode && (
              <button
                type="button"
                className="underline-offset-4 hover:text-text hover:underline"
                onClick={() => {
                  setShowCode(true);
                }}
              >
                L'e-mail contient un code ?
              </button>
            )}
            <button
              type="button"
              className="underline-offset-4 hover:text-text hover:underline"
              onClick={() => {
                setStep("email");
                setCode("");
                setShowCode(false);
                setError(null);
              }}
            >
              Changer d'adresse
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}
