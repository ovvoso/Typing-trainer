import { useState, type FormEvent, type ReactNode } from "react";
import { LogIn, MailCheck, Send, UserPlus } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { useT, type Text } from "../../shared/i18n";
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
  const t = useT();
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

  const fail = (message: Text) => {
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
      fail({
        fr: "Choisis un nom ou un pseudo.",
        en: "Choose a name or nickname.",
      });
      return;
    }
    if (!isEmail(email)) {
      fail({ fr: "Adresse e-mail invalide.", en: "Invalid email address." });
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
        fail({ fr: "Entre ton mot de passe.", en: "Enter your password." });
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
      <p>{t(error.message)}</p>
      {error.code === "email_not_confirmed" && (
        <button
          type="button"
          disabled={busy}
          className={`${LINK} self-start`}
          onClick={() => {
            void resend();
          }}
        >
          {t({
            fr: "Renvoyer l'e-mail de confirmation",
            en: "Resend the confirmation email",
          })}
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
          {t({ fr: "Me connecter", en: "Sign in" })}
        </button>
      )}
    </div>
  );

  if (sent === "confirm") {
    return (
      <div className="flex flex-col gap-4">
        <Notice>
          <p className="font-extrabold">
            {t({ fr: "Plus qu'une étape !", en: "One more step!" })}
          </p>
          <p>
            {t({
              fr: "Clique sur le lien envoyé à",
              en: "Click the link sent to",
            })}{" "}
            <span className="font-bold">{email}</span>{" "}
            {t({
              fr: "pour confirmer ton adresse : tu arriveras connecté. Pense à regarder dans les spams.",
              en: "to confirm your address: you will arrive signed in. Check your spam folder too.",
            })}
          </p>
          {resent && (
            <p className="text-sm text-subtle">
              {t({ fr: "E-mail renvoyé.", en: "Email sent again." })}
            </p>
          )}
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
            {t({ fr: "Renvoyer l'e-mail", en: "Resend the email" })}
          </button>
          <button
            type="button"
            className={LINK}
            onClick={() => {
              switchTo("signin");
            }}
          >
            {t({
              fr: "J'ai confirmé : me connecter",
              en: "I confirmed: sign in",
            })}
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
            {t({
              fr: "Si un compte existe pour",
              en: "If an account exists for",
            })}{" "}
            <span className="font-bold">{email}</span>
            {t({
              fr: ", tu vas recevoir un lien pour choisir un nouveau mot de passe. Pense à regarder dans les spams.",
              en: ", you will get a link to choose a new password. Check your spam folder too.",
            })}
          </p>
        </Notice>
        <button
          type="button"
          className={`${LINK} self-center text-sm`}
          onClick={() => {
            switchTo("signin");
          }}
        >
          {t({ fr: "Retour à la connexion", en: "Back to sign in" })}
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
            {t({ fr: "Ton nom ou pseudo", en: "Your name or nickname" })}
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
          {t({ fr: "Adresse e-mail", en: "Email address" })}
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
          label={t({ fr: "Mot de passe", en: "Password" })}
          value={password}
          onChange={setPassword}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          hint={
            mode === "signup"
              ? t({
                  fr: "8 caractères au moins, avec des lettres et des chiffres.",
                  en: "At least 8 characters, with letters and digits.",
                })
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
          {t({ fr: "Mot de passe oublié ?", en: "Forgot password?" })}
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
          ? t({ fr: "Un instant…", en: "One moment…" })
          : mode === "signup"
            ? t({ fr: "Créer mon profil", en: "Create my profile" })
            : mode === "signin"
              ? t({ fr: "Se connecter", en: "Sign in" })
              : t({ fr: "Recevoir le lien", en: "Get the link" })}
      </Button>
      {mode === "signup" && (
        <p className="text-center text-xs text-subtle">
          {t({
            fr: "En créant ton profil, tu acceptes les",
            en: "By creating your profile, you accept the",
          })}{" "}
          <a href={hrefFor("terms")} className={LINK}>
            {t({ fr: "conditions d'utilisation", en: "terms of use" })}
          </a>{" "}
          {t({ fr: "et la", en: "and the" })}{" "}
          <a href={hrefFor("privacy")} className={LINK}>
            {t({ fr: "politique de confidentialité", en: "privacy policy" })}
          </a>
          .
        </p>
      )}
      <p className="text-center text-sm text-subtle">
        {mode === "signup" ? (
          <>
            {t({ fr: "Déjà un compte ?", en: "Already have an account?" })}{" "}
            <button
              type="button"
              className={LINK}
              onClick={() => {
                switchTo("signin");
              }}
            >
              {t({ fr: "Se connecter", en: "Sign in" })}
            </button>
          </>
        ) : mode === "signin" ? (
          <>
            {t({ fr: "Pas encore de profil ?", en: "No profile yet?" })}{" "}
            <button
              type="button"
              className={LINK}
              onClick={() => {
                switchTo("signup");
              }}
            >
              {t({ fr: "Créer mon profil", en: "Create my profile" })}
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
            {t({ fr: "Retour à la connexion", en: "Back to sign in" })}
          </button>
        )}
      </p>
    </form>
  );
}
