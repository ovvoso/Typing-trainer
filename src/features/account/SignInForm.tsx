import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { isEmail, isOtpCode } from "./config";

const INPUT =
  "min-h-12 rounded-2xl border-2 border-border bg-bg px-4 text-base text-text outline-none placeholder:text-subtle focus:border-accent";

interface Props {
  sendCode: (email: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  /** Préfixe des identifiants de champs (plusieurs formulaires par page). */
  id?: string;
}

/**
 * Connexion sans mot de passe : l'e-mail reçoit un code (ou un lien). Crée
 * le compte s'il n'existe pas encore ; sinon retrouve ses données.
 */
export function SignInForm({ sendCode, verifyCode, id = "account" }: Props) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) {
      setError("Adresse e-mail invalide.");
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await sendCode(email);
    setBusy(false);
    if (failure) setError(failure);
    else setStep("code");
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!isOtpCode(code)) {
      setError("Le code contient seulement des chiffres.");
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await verifyCode(email, code);
    setBusy(false);
    if (failure) setError(failure);
  };

  return (
    <div className="flex flex-col gap-3">
      {step === "email" ? (
        <form
          onSubmit={(e) => {
            void submitEmail(e);
          }}
          noValidate
          className="flex flex-wrap gap-3"
        >
          <label htmlFor={`${id}-email`} className="sr-only">
            Adresse e-mail
          </label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            placeholder="ton@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
            className={`${INPUT} min-w-56 flex-1`}
          />
          <Button
            type="submit"
            disabled={busy}
            icon={<Mail size={18} aria-hidden="true" />}
          >
            {busy ? "Envoi…" : "Recevoir le lien"}
          </Button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            void submitCode(e);
          }}
          className="flex flex-col gap-3"
        >
          <p className="text-sm text-subtle">
            E-mail envoyé à <span className="font-bold text-text">{email}</span>
            . Clique sur le lien de connexion depuis cet appareil, dans ce
            navigateur. Pense à regarder dans les spams. Si l'e-mail contient un
            code, tu peux aussi l'entrer ici.
          </p>
          <div className="flex flex-wrap gap-3">
            <label htmlFor={`${id}-code`} className="sr-only">
              Code reçu par e-mail
            </label>
            <input
              id={`${id}-code`}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={10}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, ""));
              }}
              className={`${INPUT} w-40 font-mono tracking-widest`}
            />
            <Button type="submit" disabled={busy}>
              {busy ? "Vérification…" : "Se connecter"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setStep("email");
                setCode("");
                setError(null);
              }}
            >
              Changer d'adresse
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}
