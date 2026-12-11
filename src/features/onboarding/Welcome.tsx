import { useState } from "react";
import { ArrowLeft, Cloud, Flame, Map as MapIcon } from "lucide-react";
import {
  LOCALES,
  localeStore,
  useLocale,
  useT,
  type Locale,
  type Text,
} from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { Segmented } from "../../shared/ui/Segmented";
import { AUTH_TEXTS, type AuthMode } from "../account/auth";
import { AuthForm } from "../account/AuthForm";
import type { useAccount } from "../account/useAccount";
import { HandsLookPicker } from "../hands/HandsLookPicker";
import { KeyboardHands } from "../hands/KeyboardHands";
import { loadLook, saveLook } from "../hands/look";
import { Mascot, MascotMoment } from "../mascot/Mascot";

interface Props {
  account: ReturnType<typeof useAccount>;
  /** Première visite terminée : on entre dans l'app. */
  onStart: () => void;
}

const FEATURES: readonly {
  Icon: typeof MapIcon;
  color: string;
  text: Text;
}[] = [
  {
    Icon: MapIcon,
    color: "text-success",
    text: {
      fr: "Plus de 100 leçons, pas à pas, de la première touche aux textes complets.",
      en: "Over 100 step-by-step lessons, from your first key to full texts.",
    },
  },
  {
    Icon: Flame,
    color: "text-streak",
    text: {
      fr: "Un objectif du jour et une série pour garder le rythme.",
      en: "A daily goal and a streak to keep the pace.",
    },
  },
  {
    Icon: Cloud,
    color: "text-info",
    text: {
      fr: "Tes progrès sur tous tes appareils, avec un compte gratuit.",
      en: "Your progress on all your devices, with a free account.",
    },
  },
];

/**
 * Accueil de la première visite : commencer tout de suite, ou retrouver son
 * compte (ses données se synchronisent dès la connexion).
 */
export function Welcome({ account, onStart }: Props) {
  const t = useT();
  const locale = useLocale();
  const [step, setStep] = useState<"intro" | "hands" | "signin">("intro");
  const [look, setLook] = useState(loadLook);
  const [mode, setMode] = useState<AuthMode>("signin");
  const canSignIn = account.state.status === "signedOut";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <main
        className={`flex w-full flex-col items-center gap-8 text-center ${step === "hands" ? "max-w-2xl" : "max-w-md"}`}
      >
        {step === "intro" && (
          <Segmented
            label={t({ fr: "Langue", en: "Language" })}
            value={locale}
            onChange={(value: Locale) => {
              localeStore.set(value);
            }}
            options={(Object.keys(LOCALES) as Locale[]).map((id) => ({
              value: id,
              label: LOCALES[id],
            }))}
          />
        )}
        {step === "hands" ? (
          <>
            <Mascot mood="wave" size={96} />
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-black text-text">
                {t({
                  fr: "Des mains à ton image",
                  en: "Hands that look like yours",
                })}
              </h1>
              <p className="text-lg text-subtle">
                {t({
                  fr: "Dans les leçons, des mains te montrent où poser chaque doigt. Dis-moi qui tu es pour qu'elles te ressemblent.",
                  en: "In lessons, hands show you where to put each finger. Tell me who you are so they look like you.",
                })}
              </p>
            </div>
            <KeyboardHands
              look={look}
              label={t({
                fr: "Aperçu des mains posées sur le clavier",
                en: "Preview of the hands on the keyboard",
              })}
            />
            <HandsLookPicker value={look} onChange={setLook} large />
            <Button
              size="lg"
              block
              autoFocus
              onClick={() => {
                saveLook(look);
                onStart();
              }}
            >
              {t({ fr: "Continuer", en: "Continue" })}
            </Button>
          </>
        ) : step === "intro" ? (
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
                {t({
                  fr: "Apprends à taper vite, sans regarder le clavier.",
                  en: "Learn to type fast without looking at the keyboard.",
                })}
              </p>
            </div>

            <ul className="flex w-full flex-col gap-3 text-left">
              {FEATURES.map(({ Icon, color, text }) => (
                <li
                  key={text.fr}
                  className="flex items-center gap-4 rounded-2xl border-2 border-border bg-surface p-4"
                >
                  <Icon
                    size={28}
                    aria-hidden="true"
                    className={`shrink-0 ${color}`}
                  />
                  <span className="font-semibold text-text">{t(text)}</span>
                </li>
              ))}
            </ul>

            <div className="flex w-full flex-col gap-3">
              <Button
                size="lg"
                block
                autoFocus
                onClick={() => {
                  setStep("hands");
                }}
              >
                {t({ fr: "Commencer", en: "Get started" })}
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
                  {t({
                    fr: "J'ai déjà un compte",
                    en: "I already have an account",
                  })}
                </Button>
              )}
            </div>
            <a
              href="/decouvrir/"
              className="text-sm font-bold text-info-ink underline-offset-4 hover:underline"
            >
              {t({
                fr: "En savoir plus sur frappe",
                en: "Learn more about frappe",
              })}
            </a>
          </>
        ) : step === "signin" ? (
          <>
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-black text-text">
                {t(AUTH_TEXTS[mode].title)}
              </h1>
              <p className="text-base text-subtle">
                {t(AUTH_TEXTS[mode].intro)}
              </p>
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
              {t({ fr: "Retour", en: "Back" })}
            </Button>
          </>
        ) : null}
      </main>
    </div>
  );
}
