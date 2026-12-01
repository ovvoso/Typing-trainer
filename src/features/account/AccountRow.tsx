import { useState, type FormEvent } from "react";
import { CloudOff, LogOut, Mail, UserRound } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { IconTile } from "../../shared/ui/IconTile";
import { ListRow } from "../../shared/ui/List";
import { isEmail, isOtpCode } from "./config";
import type { AccountState } from "./useAccount";
import { Avatar } from "./AccountChip";
import { SyncStatusLine } from "../sync/SyncStatusLine";

interface Props {
  state: AccountState;
  sendCode: (email: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const INPUT =
  "min-h-12 rounded-2xl border-2 border-border bg-bg px-4 text-base text-text outline-none placeholder:text-subtle focus:border-accent";

/** Ligne « Compte » des réglages : connexion par e-mail, sans mot de passe. */
export function AccountRow({ state, sendCode, verifyCode, signOut }: Props) {
  if (state.status === "disabled") {
    return (
      <ListRow
        icon={
          <IconTile color="bg-muted">
            <CloudOff size={22} />
          </IconTile>
        }
        title="Compte"
        detail="Bientôt disponible."
      />
    );
  }
  if (state.status === "signedIn") {
    return (
      <ListRow
        icon={<Avatar email={state.email} />}
        title={state.email}
        detail={<SyncStatusLine />}
        control={
          <Button
            variant="secondary"
            onClick={() => {
              void signOut();
            }}
            aria-label="Se déconnecter"
            icon={<LogOut size={18} aria-hidden="true" />}
          >
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        }
      />
    );
  }
  return (
    <ListRow
      icon={
        <IconTile color="bg-info">
          <UserRound size={22} />
        </IconTile>
      }
      title="Ton compte"
      detail={
        state.status === "loading"
          ? "Chargement…"
          : "Retrouve tes progrès sur tous tes appareils."
      }
    >
      {state.status === "signedOut" && (
        <>
          {state.error && (
            <p role="alert" className="text-sm font-semibold text-error">
              {state.error}
            </p>
          )}
          <SignInForm sendCode={sendCode} verifyCode={verifyCode} />
        </>
      )}
    </ListRow>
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
          className="flex flex-wrap gap-3"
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
          <Button
            type="submit"
            disabled={busy}
            icon={<Mail size={18} aria-hidden="true" />}
          >
            {busy ? "Envoi…" : "Recevoir un lien"}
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
            . Ouvre le lien sur cet appareil, ou entre le code reçu.
          </p>
          <div className="flex flex-wrap gap-3">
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
