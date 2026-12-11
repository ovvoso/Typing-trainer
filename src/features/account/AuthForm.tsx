import { useState, type FormEvent, type ReactNode } from "react";
import { LogIn, MailCheck, Send, UserPlus } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { passwordProblem, type AuthMode, type AuthResult } from "./auth";
import { isEmail } from "./config";
import { INPUT, LABEL, LINK } from "./fields";
import { PasswordInput } from "./PasswordInput";
import { cleanName, NAME_MAX_LENGTH } from "./profile";
import type { useAccount } from "./useAccount";

type Account = Pick<
  ReturnType<typeof useAccount>,
  "signUp" | "signIn" | "resendConfirmation" | "requestPasswordReset"
>;

interface Props {
  account: Account;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  /** Préfixe des identifiants de champs (plusieurs formulaires par page). */
  id?: string;
}

type Failure = Extract<AuthResult, { status: "error" }>;

/** Message de réussite, sur fond vert. */
function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border-2 border-success/50 bg-success/10 p-4 text-left"
    >
      <MailCheck
        size={28}
        aria-hidden="true"
        className="shrink-0 text-success"
      />
      <div className="flex flex-col gap-1 text-base text-text">{children}</div>
    </div>
  );
}

/**
 * Compte par e-mail et mot de passe : inscription (avec confirmation de
 * l'adresse), connexion et mot de passe oublié.
 */
export function AuthForm({
  account,
  mode,
  onModeChange,
  id = "account",
}: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  /** E-mail envoyé : confirmation de l'adresse ou réinitialisation. */
  const [sent, setSent] = useState<"confirm" | "reset" | null>(null);
  const [resent, setResent] = useState(false);

  const switchTo = (next: AuthMode) => {
    setError(null);
    setSent(null);
    setResent(false);
    setPassword("");
    onModeChange(next);
  };

  const fail = (message: string) => {
    setError({ status: "error", message });
  };

  const run = async (action: () => Promise<AuthResult>) => {
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (result.status === "error") setError(result);
    return result;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "signup" && cleanName(name) === "") {
      fail("Choisis un nom ou un pseudo.");
      return;
    }
    if (!isEmail(email)) {
      fail("Adresse e-mail invalide.");
      return;
    }
    if (mode === "signup") {
      const problem = passwordProblem(password);
      if (problem) {
        fail(problem);
        return;
      }
      const result = await run(() => account.signUp(name, email, password));
      if (result.status === "checkEmail") setSent("confirm");
    } else if (mode === "signin") {
      if (password === "") {
        fail("Entre ton mot de passe.");
        return;
      }
      await run(() => account.signIn(email, password));
    } else {
      const result = await run(() => account.requestPasswordReset(email));
      if (result.status === "checkEmail") setSent("reset");
    }
  };

  const resend = async () => {
    const result = await run(() => account.resendConfirmation(email));
    if (result.status === "checkEmail") {
      setResent(true);
      setSent("confirm");
    }
  };

  const errorBox = error && (
    <div
      role="alert"
      className="flex flex-col gap-2 text-sm font-semibold text-error"
    >
      <p>{error.message}</p>
      {error.code === "email_not_confirmed" && (
        <button
          type="button"
          disabled={busy}
          className={`${LINK} self-start`}
          onClick={() => {
            void resend();
          }}
        >
          Renvoyer l'e-mail de confirmation
        </button>
      )}
      {error.code === "user_already_exists" && (
        <button
          type="button"
          className={`${LINK} self-start`}
          onClick={() => {
            switchTo("signin");
          }}
        >
          Me connecter
        </button>
      )}
    </div>
  );

  if (sent === "confirm") {
    return (
      <div className="flex flex-col gap-4">
        <Notice>
          <p className="font-extrabold">Plus qu'une étape !</p>
          <p>
            Clique sur le lien envoyé à{" "}
            <span className="font-bold">{email}</span> pour confirmer ton
            adresse : tu arriveras connecté. Pense à regarder dans les spams.
          </p>
          {resent && <p className="text-sm text-subtle">E-mail renvoyé.</p>}
        </Notice>
        {errorBox}
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          <button
            type="button"
            disabled={busy}
            className={LINK}
            onClick={() => {
              void resend();
            }}
          >
            Renvoyer l'e-mail
          </button>
          <button
            type="button"
            className={LINK}
            onClick={() => {
              switchTo("signin");
            }}
          >
            J'ai confirmé : me connecter
          </button>
        </div>
      </div>
    );
  }

  if (sent === "reset") {
    return (
      <div className="flex flex-col gap-4">
        <Notice>
          <p>
            Si un compte existe pour <span className="font-bold">{email}</span>,
            tu vas recevoir un lien pour choisir un nouveau mot de passe. Pense
            à regarder dans les spams.
          </p>
        </Notice>
        <button
          type="button"
          className={`${LINK} self-center text-sm`}
          onClick={() => {
            switchTo("signin");
          }}
        >
          Retour à la connexion
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        void submit(e);
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      {mode === "signup" && (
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
          Adresse e-mail
        </label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete={mode === "signup" ? "email" : "username"}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
          }}
          className={INPUT}
        />
      </div>
      {mode !== "forgot" && (
        <PasswordInput
          id={`${id}-password`}
          label="Mot de passe"
          value={password}
          onChange={setPassword}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          hint={
            mode === "signup"
              ? "8 caractères au moins, avec des lettres et des chiffres."
              : undefined
          }
        />
      )}
      {mode === "signin" && (
        <button
          type="button"
          className={`${LINK} -mt-2 self-end text-sm`}
          onClick={() => {
            switchTo("forgot");
          }}
        >
          Mot de passe oublié ?
        </button>
      )}
      {errorBox}
      <Button
        type="submit"
        size="lg"
        block
        disabled={busy}
        icon={
          mode === "signup" ? (
            <UserPlus size={20} aria-hidden="true" />
          ) : mode === "signin" ? (
            <LogIn size={20} aria-hidden="true" />
          ) : (
            <Send size={20} aria-hidden="true" />
          )
        }
      >
        {busy
          ? "Un instant…"
          : mode === "signup"
            ? "Créer mon profil"
            : mode === "signin"
              ? "Se connecter"
              : "Recevoir le lien"}
      </Button>
      {mode === "signup" && (
        <p className="text-center text-xs text-subtle">
          En créant ton profil, tu acceptes les{" "}
          <a href={hrefFor("terms")} className={LINK}>
            conditions d'utilisation
          </a>{" "}
          et la{" "}
          <a href={hrefFor("privacy")} className={LINK}>
            politique de confidentialité
          </a>
          .
        </p>
      )}
      <p className="text-center text-sm text-subtle">
        {mode === "signup" ? (
          <>
            Déjà un compte ?{" "}
            <button
              type="button"
              className={LINK}
              onClick={() => {
                switchTo("signin");
              }}
            >
              Se connecter
            </button>
          </>
        ) : mode === "signin" ? (
          <>
            Pas encore de profil ?{" "}
            <button
              type="button"
              className={LINK}
              onClick={() => {
                switchTo("signup");
              }}
            >
              Créer mon profil
            </button>
          </>
        ) : (
          <button
            type="button"
            className={LINK}
            onClick={() => {
              switchTo("signin");
            }}
          >
            Retour à la connexion
          </button>
        )}
      </p>
    </form>
  );
}
