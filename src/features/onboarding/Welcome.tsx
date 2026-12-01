import { useState } from "react";
import {
  ArrowLeft,
  Cloud,
  Flame,
  Keyboard,
  Map as MapIcon,
} from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { SignInForm } from "../account/SignInForm";
import type { useAccount } from "../account/useAccount";

interface Props {
  account: ReturnType<typeof useAccount>;
  /** Première visite terminée : on entre dans l'app. */
  onStart: () => void;
}

const FEATURES = [
  {
    Icon: MapIcon,
    color: "text-success",
    text: "Plus de 100 leçons, pas à pas, de la première touche aux textes complets.",
  },
  {
    Icon: Flame,
    color: "text-streak",
    text: "Un objectif du jour et une série pour garder le rythme.",
  },
  {
    Icon: Cloud,
    color: "text-info",
    text: "Tes progrès sur tous tes appareils, avec un compte gratuit.",
  },
] as const;

/**
 * Accueil de la première visite : commencer tout de suite, ou retrouver son
 * compte (ses données se synchronisent dès la connexion).
 */
export function Welcome({ account, onStart }: Props) {
  const [step, setStep] = useState<"intro" | "signin">("intro");
  const canSignIn = account.state.status === "signedOut";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <main className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        <span className="flex size-24 animate-pop items-center justify-center rounded-[2rem] bg-accent text-on-accent shadow-[0_6px_0_color-mix(in_oklab,var(--color-accent),black_30%)]">
          <Keyboard size={56} strokeWidth={2.2} aria-hidden="true" />
        </span>

        {step === "intro" ? (
          <>
            <div className="flex flex-col gap-3">
              <h1 className="text-4xl font-black tracking-tight text-accent-ink">
                frappe
              </h1>
              <p className="text-xl font-extrabold text-text">
                Apprends à taper vite, sans regarder le clavier.
              </p>
            </div>

            <ul className="flex w-full flex-col gap-3 text-left">
              {FEATURES.map(({ Icon, color, text }) => (
                <li
                  key={text}
                  className="flex items-center gap-4 rounded-2xl border-2 border-border bg-surface p-4"
                >
                  <Icon
                    size={28}
                    aria-hidden="true"
                    className={`shrink-0 ${color}`}
                  />
                  <span className="font-semibold text-text">{text}</span>
                </li>
              ))}
            </ul>

            <div className="flex w-full flex-col gap-3">
              <Button size="lg" block onClick={onStart} autoFocus>
                Commencer
              </Button>
              {canSignIn && (
                <Button
                  size="lg"
                  variant="secondary"
                  block
                  onClick={() => {
                    setStep("signin");
                  }}
                >
                  J'ai déjà un compte
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-black text-text">
                Content de te revoir !
              </h1>
              <p className="text-base text-subtle">
                Entre ton e-mail : tu recevras un lien de connexion, et tes
                leçons, ta série et tes statistiques reviendront aussitôt.
              </p>
            </div>
            <div className="w-full text-left">
              {account.state.status === "signedOut" && account.state.error && (
                <p
                  role="alert"
                  className="mb-3 text-sm font-semibold text-error"
                >
                  {account.state.error}
                </p>
              )}
              <SignInForm
                sendCode={account.sendCode}
                verifyCode={account.verifyCode}
                id="welcome"
              />
            </div>
            <Button
              variant="ghost"
              onClick={() => {
                setStep("intro");
              }}
              icon={<ArrowLeft size={18} aria-hidden="true" />}
            >
              Retour
            </Button>
          </>
        )}
      </main>
    </div>
  );
}
