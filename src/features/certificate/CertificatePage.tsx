import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Award, RotateCcw, Timer } from "lucide-react";
import { goBack, hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { INPUT, LABEL } from "../account/fields";
import type { AccountState } from "../account/useAccount";
import type { Heatmap } from "../keyboard/heatmap";
import { useLayout } from "../keyboard/LayoutContext";
import { LESSON_CONTENT } from "../lessons/content";
import { MascotSays } from "../mascot/Mascot";
import { isCertificateUnlocked } from "../pro/pro";
import { usePaymentConfig, type PaymentView } from "../pro/usePaymentConfig";
import type { ProView } from "../pro/usePro";
import { recordPlay } from "../session/recordPlay";
import { selectStats } from "../typing/engine";
import { TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import {
  useTypingEngine,
  type EngineConfig,
  type EngineState,
} from "../typing/useTypingEngine";
import {
  certificateName,
  certificateStore,
  keepBest,
  levelOf,
  LEVELS,
  MIN_ACCURACY,
  TEST_SECONDS,
  testResult,
  type Certificate,
  type TestResult,
} from "./certificate";
import { CertificateCard } from "./CertificateCard";
import { CertificateShare } from "./CertificateShare";
import { CertificateUnlock } from "./CertificateUnlock";
import { useT, type Text } from "../../shared/i18n";

interface Props {
  heatmap: Heatmap;
  /** Compte : son nom est inscrit sur le certificat, ses droits le débloquent. */
  account: AccountState;
  /** Droits Pro du compte (certificats débloqués). */
  pro: { view: ProView; refresh: () => void };
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

/** Textes du test : prose française avec accents et ponctuation. */
const TEST_TEXTS = [
  ...(LESSON_CONTENT.dictations.texts ?? []),
  ...(LESSON_CONTENT.fables.texts ?? []),
  ...(LESSON_CONTENT.quotes.texts ?? []),
];

const close = () => {
  goBack(hrefFor("lessons"));
};

type Step =
  | { kind: "intro" }
  | { kind: "test"; round: number }
  | { kind: "result"; result: TestResult }
  /** Le meilleur certificat, revu depuis l'accueil du test. */
  | { kind: "best"; certificate: Certificate };

/** Test de vitesse certifié : règles, test d'une minute, certificat. */
export function CertificatePage({
  heatmap,
  account,
  pro,
  onType,
  onPlayed,
}: Props) {
  const t = useT();
  const accountName = account.status === "signedIn" ? account.name : null;
  const userId = account.status === "signedIn" ? account.userId : null;
  const payment = usePaymentConfig(userId);
  const [step, setStep] = useState<Step>({ kind: "intro" });
  const [best, setBest] = useState(() => certificateStore.load().best);
  const [typedName, setName] = useState(certificateName.load);
  // Connecté : le nom du compte (même s'il arrive après l'ouverture).
  const name = accountName ?? typedName;
  const round = step.kind === "test" ? step.round : 0;
  const layout = useLayout();

  const start = () => {
    if (!accountName) certificateName.save(name.trim());
    setStep({ kind: "test", round: round + 1 });
  };

  if (step.kind === "test") {
    return (
      <TestRun
        key={step.round}
        round={step.round}
        heatmap={heatmap}
        onType={onType}
        onFinish={(wpm, accuracy, now) => {
          const result = testResult(name, wpm, accuracy, now, layout.id);
          if (result.valid) {
            const next = keepBest(certificateStore.load(), result.certificate);
            certificateStore.save(next);
            setBest(next.best);
          }
          setStep({ kind: "result", result });
          onPlayed(now);
        }}
      />
    );
  }

  if (step.kind === "result" || step.kind === "best") {
    const result: TestResult =
      step.kind === "best"
        ? { valid: true, certificate: step.certificate }
        : step.result;
    return (
      <Result
        result={result}
        best={best}
        review={step.kind === "best"}
        account={account}
        pro={pro.view}
        payment={payment.view}
        onUnlocked={pro.refresh}
        onRetry={start}
        onClose={close}
      />
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 text-center">
      <MascotSays mood="wave">
        {t({
          fr: "Prêt pour ton certificat ? Une minute, et je note tout !",
          en: "Ready for your certificate? One minute, and I note everything!",
        })}
      </MascotSays>
      <h1 className="text-3xl font-black text-text">
        {t({ fr: "Test de vitesse certifié", en: "Certified speed test" })}
      </h1>
      <ul className="flex w-full flex-col gap-2 text-left text-base font-semibold text-text">
        <Rule icon={<Timer size={22} aria-hidden="true" />}>
          {t({
            fr: "Une minute sur un texte suivi, avec accents et ponctuation.",
            en: "One minute on a French text, with accents and punctuation.",
          })}
        </Rule>
        <Rule icon={<Award size={22} aria-hidden="true" />}>
          {t({
            fr: `${String(MIN_ACCURACY)} % de précision au moins pour obtenir le certificat. Tu peux corriger tes fautes.`,
            en: `At least ${String(MIN_ACCURACY)}% accuracy to earn the certificate. You can fix your mistakes.`,
          })}
        </Rule>
      </ul>

      <p className="text-sm text-subtle">
        {t({ fr: "Niveaux :", en: "Levels:" })}{" "}
        {[...LEVELS]
          .reverse()
          .map((l) =>
            l.minWpm === 0
              ? t(l.name)
              : `${t(l.name)} (${String(l.minWpm)} ${t({ fr: "mpm", en: "wpm" })})`,
          )
          .join(" · ")}
      </p>

      {!accountName && (
        <div className="flex w-full flex-col gap-1.5 text-left">
          <label htmlFor="certificate-name" className={LABEL}>
            {t({
              fr: "Nom inscrit sur le certificat",
              en: "Name written on the certificate",
            })}
          </label>
          <input
            id="certificate-name"
            autoComplete="name"
            maxLength={40}
            value={typedName}
            onChange={(e) => {
              setName(e.target.value);
            }}
            className={INPUT}
          />
        </div>
      )}

      <div className="flex w-full flex-col-reverse gap-3 sm:flex-row">
        <Button
          variant="secondary"
          size="lg"
          block
          onClick={close}
          icon={<ArrowLeft size={20} aria-hidden="true" />}
        >
          {t({ fr: "Retour", en: "Back" })}
        </Button>
        <Button
          size="lg"
          block
          onClick={start}
          disabled={name.trim() === ""}
          icon={<Timer size={20} aria-hidden="true" />}
        >
          {t({ fr: "Commencer le test", en: "Start the test" })}
        </Button>
      </div>

      {best && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm font-bold text-subtle">
            {t({
              fr: `Ton meilleur certificat : ${String(best.wpm)} mpm, ${String(best.accuracy)} % (${levelOf(best.wpm).name.fr})`,
              en: `Your best certificate: ${String(best.wpm)} wpm, ${String(best.accuracy)}% (${levelOf(best.wpm).name.en})`,
            })}
          </p>
          <Button
            variant="ghost"
            onClick={() => {
              setStep({ kind: "best", certificate: best });
            }}
            icon={<Award size={20} aria-hidden="true" />}
          >
            {t({
              fr: "Voir mon meilleur certificat",
              en: "See my best certificate",
            })}
          </Button>
        </div>
      )}
    </section>
  );
}

function Rule({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border-2 border-border bg-surface p-4 [&>svg]:shrink-0 [&>svg]:text-accent-ink">
      {icon}
      <span>{children}</span>
    </li>
  );
}

/** Le test lui-même : une minute de frappe. */
function TestRun({
  round,
  heatmap,
  onType,
  onFinish,
}: {
  round: number;
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  onFinish: (wpm: number, accuracy: number, now: number) => void;
}) {
  const t = useT();
  const config: EngineConfig = {
    mode: "time",
    amount: TEST_SECONDS,
    lang: "fr",
    punctuation: false,
    accents: true,
    numbers: false,
    lesson: { keys: "", newKeys: "", texts: TEST_TEXTS },
    focus: null,
    session: `certificate-${String(round)}`,
  };

  const handleFinish = (state: EngineState) => {
    const { wpm, accuracy } = selectStats(state);
    const now = Date.now();
    recordPlay(state, now, undefined, () => ({}));
    onFinish(wpm, accuracy, now);
  };

  const { target, input, status, timeLeft, reset } = useTypingEngine(config, {
    onType,
    onFinish: handleFinish,
  });

  // Échap = abandonner ; Tab = recommencer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [reset]);

  return (
    <>
      <TypingView
        header={
          <div className="flex w-full max-w-3xl items-center gap-4">
            <Button
              variant="ghost"
              onClick={close}
              aria-label={t({ fr: "Abandonner le test", en: "Quit the test" })}
              className="!px-2"
              icon={
                <ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />
              }
            />
            <span className="flex-1 text-center text-lg font-black text-text">
              {t({
                fr: "Test de vitesse certifié",
                en: "Certified speed test",
              })}
            </span>
            <span className="w-10" />
          </div>
        }
        status={status}
        live={Math.ceil(timeLeft)}
        target={target}
        input={input}
      />
      <TypingFooter nextChar={target[input.length] ?? null} heatmap={heatmap} />
    </>
  );
}

/** Certificat obtenu, ou test non valide. */
function Result({
  result,
  best,
  review,
  account,
  pro,
  payment,
  onUnlocked,
  onRetry,
  onClose,
}: {
  result: TestResult;
  best: Certificate | null;
  /** Certificat revu (pas un test qui vient de finir). */
  review: boolean;
  account: AccountState;
  pro: ProView;
  payment: PaymentView;
  onUnlocked: () => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const card = useRef<HTMLDivElement>(null);
  if (!result.valid) {
    return (
      <section className="flex flex-col items-center gap-6 text-center">
        <MascotSays mood="encourage">
          {t({
            fr: `Précision de ${String(result.accuracy)} % : il en faut ${String(MIN_ACCURACY)} pour le certificat. Va moins vite, tu y es presque !`,
            en: `Accuracy ${String(result.accuracy)}%: you need ${String(MIN_ACCURACY)} for the certificate. Slow down, you are almost there!`,
          })}
        </MascotSays>
        <h1 className="text-3xl font-black text-text">
          {t({ fr: "Test non validé", en: "Test not passed" })}
        </h1>
        <Actions onRetry={onRetry} onClose={onClose} />
      </section>
    );
  }

  const { certificate } = result;
  const isBest = best?.code === certificate.code;
  const unlocked =
    pro.status === "ready" &&
    isCertificateUnlocked(pro.value, certificate.code);
  let message: Text = {
    fr: "Certificat obtenu, bravo !",
    en: "Certificate earned, well done!",
  };
  if (review) {
    message = {
      fr: "Voici ton meilleur certificat.",
      en: "Here is your best certificate.",
    };
  } else if (isBest) {
    message = {
      fr: "Certificat obtenu ! C'est ton meilleur résultat.",
      en: "Certificate earned! It is your best result.",
    };
  }
  return (
    <section className="flex flex-col items-center gap-6 text-center">
      <MascotSays mood="cheer">{t(message)}</MascotSays>
      <div ref={card} className="flex w-full justify-center">
        <CertificateCard certificate={certificate} preview={!unlocked} />
      </div>
      <div className="flex w-full max-w-lg flex-col gap-3">
        {unlocked ? (
          <CertificateShare certificate={certificate} card={card} />
        ) : (
          <CertificateUnlock
            certificate={certificate}
            account={account}
            view={pro}
            payment={payment}
            onUnlocked={onUnlocked}
          />
        )}
        <Actions onRetry={onRetry} onClose={onClose} />
      </div>
    </section>
  );
}

function Actions({
  onRetry,
  onClose,
}: {
  onRetry: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <div className="flex w-full max-w-lg flex-col-reverse gap-3 sm:flex-row">
      <Button
        variant="secondary"
        size="lg"
        block
        onClick={onClose}
        icon={<ArrowLeft size={20} aria-hidden="true" />}
      >
        {t({ fr: "Terminer", en: "Finish" })}
      </Button>
      <Button
        variant="secondary"
        size="lg"
        block
        onClick={onRetry}
        icon={<RotateCcw size={20} aria-hidden="true" />}
      >
        {t({ fr: "Repasser le test", en: "Retake the test" })}
      </Button>
    </div>
  );
}
