import { useState, type FormEvent } from "react";
import { Card } from "../../shared/ui/Card";
import { isEmail, isOtpCode } from "./config";
import type { AccountState } from "./useAccount";
import { SyncStatusLine } from "../sync/SyncStatusLine";

interface Props {
  state: AccountState;
  sendCode: (email: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const INPUT =
  "rounded-md bg-bg px-3 py-2 text-sm text-text ring-1 ring-muted outline-none placeholder:text-subtle focus:ring-accent";
const PRIMARY =
  "rounded-md bg-accent px-4 py-2 text-sm text-bg transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60";

/** Connexion par e-mail et code à usage unique, sans mot de passe. */
export function AccountCard({ state, sendCode, verifyCode, signOut }: Props) {
  return (
    <Card
      title="Compte"
      description="Connecte-toi pour retrouver ta progression sur tous tes appareils. Sans compte, tout reste enregistré sur cet appareil."
    >
      {state.status === "disabled" && (
        <p className="text-sm text-subtle">
          Les comptes ne sont pas encore disponibles dans cette version.
        </p>
      )}
      {state.status === "loading" && (
        <p className="text-sm text-subtle">Chargement du compte…</p>
      )}
      {state.status === "signedOut" && (
        <>
          {state.error && (
            <p role="alert" className="text-sm text-error">
              {state.error}
            </p>
          )}
          <SignInForm sendCode={sendCode} verifyCode={verifyCode} />
        </>
      )}
      {state.status === "signedIn" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm text-subtle">
              Connecté en tant que{" "}
              <span className="text-text">{state.email}</span>
            </p>
            <SyncStatusLine />
          </div>
          <button
            onClick={() => {
              void signOut();
            }}
            className="rounded-md px-3 py-1.5 text-sm text-subtle ring-1 ring-muted transition-colors hover:text-text"
          >
            Se déconnecter
          </button>
        </div>
      )}
    </Card>
  );
}

function SignInForm({
  sendCode,
  verifyCode,
}: Pick<Props, "sendCode" | "verifyCode">) {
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
          className="flex flex-wrap gap-2"
        >
          <label htmlFor="account-email" className="sr-only">
            Adresse e-mail
          </label>
          <input
            id="account-email"
            type="email"
            autoComplete="email"
            placeholder="ton@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
            className={`${INPUT} min-w-56 flex-1`}
          />
          <button type="submit" disabled={busy} className={PRIMARY}>
            {busy ? "Envoi…" : "Recevoir un e-mail"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            void submitCode(e);
          }}
          className="flex flex-col gap-2"
        >
          <p className="text-sm text-subtle">
            E-mail envoyé à <span className="text-text">{email}</span> (il peut
            mettre une minute à arriver, pense aux indésirables). Clique sur le
            lien qu'il contient depuis cet appareil, ou entre le code s'il y en
            a un.
          </p>
          <div className="flex flex-wrap gap-2">
            <label htmlFor="account-code" className="sr-only">
              Code reçu par e-mail
            </label>
            <input
              id="account-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={10}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, ""));
              }}
              className={`${INPUT} w-40 tracking-widest`}
            />
            <button type="submit" disabled={busy} className={PRIMARY}>
              {busy ? "Vérification…" : "Se connecter"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setError(null);
              }}
              className="rounded-md px-3 py-2 text-sm text-subtle transition-colors hover:text-text"
            >
              Changer d'adresse
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
