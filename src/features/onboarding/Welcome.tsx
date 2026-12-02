import { useState } from "react";
import { ArrowLeft, Cloud, Flame, Map as MapIcon } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { AUTH_TEXTS, type AuthMode } from "../account/auth";
import { AuthForm } from "../account/AuthForm";
import type { useAccount } from "../account/useAccount";
import { Mascot, MascotMoment } from "../mascot/Mascot";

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
  const [mode, setMode] = useState<AuthMode>("signin");
  const canSignIn = account.state.status === "signedOut";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <main className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        {step === "intro" ? (
          <MascotMoment moment="welcome" size={120} />
        ) : (
          <Mascot mood="happy" size={104} />
        )}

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
            <a
              href="/decouvrir/"
              className="text-sm font-bold text-info-ink underline-offset-4 hover:underline"
            >
              En savoir plus sur frappe
            </a>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-black text-text">
                {AUTH_TEXTS[mode].title}
              </h1>
              <p className="text-base text-subtle">{AUTH_TEXTS[mode].intro}</p>
            </div>
            <div className="w-full text-left">
              <AuthForm
                account={account}
                mode={mode}
                onModeChange={setMode}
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
