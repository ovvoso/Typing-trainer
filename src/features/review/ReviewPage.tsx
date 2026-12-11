import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { goBack, hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { ProgressBar } from "../../shared/ui/ProgressBar";
import type { Heatmap } from "../keyboard/heatmap";
import { Mascot } from "../mascot/Mascot";
import { recordPlay, type Earned } from "../session/recordPlay";
import { userData } from "../sync/userData";
import { missedWords } from "../typing/engine";
import { layoutPreference } from "../keyboard/LayoutContext";
import { learnedPool, usesOnly } from "../lessons/learned";
import { Kbd, TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import {
  useTypingEngine,
  type EngineConfig,
  type EngineState,
} from "../typing/useTypingEngine";
import { markMastered, wordsToReview } from "./missedWords";
import { ProTeaser } from "./ProTeaser";
import {
  findWeakKeys,
  reviewText,
  TARGETED_WORDS,
  targetedText,
  type WeakKey,
} from "./review";
import { ReviewComplete, type WordsReport } from "./ReviewComplete";

interface Props {
  heatmap: Heatmap;
  /** Abonné frappe Pro : révision ciblée sur les mots ratés. */
  pro: boolean;
  onType: (correct: boolean) => void;
  /** Une partie vient d'être enregistrée (rafraîchit l'objectif du jour). */
  onPlayed: (now: number) => void;
}

/** Une séance : touches travaillées (état avant la séance) et texte. */
interface Plan {
  /** Numéro de la séance depuis l'ouverture de la page (0 : la première). */
  round: number;
  weak: WeakKey[];
  /** Mots ratés travaillés (séance ciblée Pro), sinon vide. */
  missed: string[];
  /** Mots ratés en attente (pour l'invitation à Pro). */
  waiting: number;
  words: string[];
}

function makePlan(heatmap: Heatmap, round: number, pro: boolean): Plan {
  // Seulement les touches déjà apprises dans le parcours.
  const data = userData.get();
  const { keys, capitals, pool } = learnedPool(
    data.lessons,
    layoutPreference.load(),
  );
  const weak = findWeakKeys(heatmap).filter((k) =>
    usesOnly(k.key, keys, capitals),
  );
  const toReview = wordsToReview(data.words, TARGETED_WORDS * 2)
    .filter((w) => usesOnly(w.word, keys, capitals))
    .slice(0, TARGETED_WORDS);
  const waiting = toReview.length;
  if (pro && waiting > 0) {
    const missed = toReview.map((w) => w.word);
    return {
      round,
      weak,
      missed,
      waiting,
      words: targetedText(missed, weak, pool),
    };
  }
  return { round, weak, missed: [], waiting, words: reviewText(weak, pool) };
}

function keyLabel(key: string): string {
  return key === " " ? "espace" : key;
}

const close = () => {
  goBack(hrefFor("lessons"));
};

/** Rien à réviser : pas assez de frappes, ou plus aucune touche fragile. */
function NothingToReview({
  afterSession,
  waiting,
}: {
  afterSession: boolean;
  /** Mots ratés en attente (sans Pro). */
  waiting: number;
}) {
  return (
    <section className="flex flex-col items-center gap-6 text-center">
      <Mascot mood={afterSession ? "cheer" : "think"} size={128} />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-text">
          {afterSession ? "Plus rien à réviser !" : "Rien à réviser"}
        </h1>
        <p className="max-w-md text-lg font-semibold text-subtle">
          {afterSession
            ? "Toutes tes touches sont au niveau de ta moyenne. Continue ton parcours."
            : "Je n'ai pas repéré de touche fragile. Joue quelques leçons : je te proposerai une révision dès qu'une touche te pose problème."}
        </p>
      </div>
      <ProTeaser count={waiting} />
      <Button
        size="lg"
        onClick={close}
        icon={<ArrowLeft size={20} aria-hidden="true" />}
        autoFocus
      >
        Retour aux leçons
      </Button>
    </section>
  );
}

/** Révision intelligente : une séance sur les touches fragiles, puis le bilan. */
export function ReviewPage({ heatmap, pro, onType, onPlayed }: Props) {
  const [plan, setPlan] = useState(() => makePlan(heatmap, 0, pro));
  const again = () => {
    setPlan(makePlan(heatmap, plan.round + 1, pro));
  };

  if (plan.words.length === 0) {
    return (
      <NothingToReview afterSession={plan.round > 0} waiting={plan.waiting} />
    );
  }
  return (
    <ReviewSession
      key={plan.round}
      plan={plan}
      pro={pro}
      heatmap={heatmap}
      onType={onType}
      onPlayed={onPlayed}
      onAgain={again}
    />
  );
}

interface SessionProps extends Props {
  plan: Plan;
  onAgain: () => void;
}

interface Finished {
  goalStreak: number | null;
  earned: Earned;
  durationMs: number;
  /** Séance ciblée : mots réussis et mots encore ratés. */
  words: WordsReport | null;
}

function ReviewSession({
  plan,
  pro,
  heatmap,
  onType,
  onPlayed,
  onAgain,
}: SessionProps) {
  const [finished, setFinished] = useState<Finished | null>(null);
  const keys = plan.weak.map((k) => k.key).join("");

  const config: EngineConfig = {
    mode: "words",
    amount: plan.words.length,
    lang: "fr",
    punctuation: false,
    accents: true,
    numbers: false,
    lesson: {
      keys,
      newKeys: keys,
      words: true,
      texts: [plan.words.join(" ")],
    },
    focus: null,
    session: `review-${String(plan.round)}`,
  };

  const handleFinish = (state: EngineState) => {
    const now = Date.now();
    const { goalStreak, rewards, badges, tip } = recordPlay(
      state,
      now,
      undefined,
      () => ({}),
    );
    // Séance ciblée : un mot tapé sans faute sort de la liste.
    let words: WordsReport | null = null;
    if (plan.missed.length > 0) {
      const stillMissed = new Set(missedWords(state));
      const mastered = plan.missed.filter((w) => !stillMissed.has(w));
      userData.set({
        words: markMastered(userData.get().words, mastered, now),
      });
      words = {
        mastered,
        missed: plan.missed.filter((w) => stillMissed.has(w)),
      };
    }
    setFinished({
      words,
      goalStreak,
      earned: { rewards, badges, tip },
      durationMs:
        state.startedAt !== null && state.finishedAt !== null
          ? state.finishedAt - state.startedAt
          : 0,
    });
    onPlayed(now);
  };

  const { target, input, status, stats, keyStats, reset } = useTypingEngine(
    config,
    { onType, onFinish: handleFinish },
  );

  // Échap = quitter ; Tab = recommencer la séance.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab" && status !== "finished") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [reset, status]);

  if (status === "finished" && finished) {
    return (
      <ReviewComplete
        weak={plan.weak}
        keyStats={keyStats}
        wpm={stats.wpm}
        accuracy={stats.accuracy}
        durationMs={finished.durationMs}
        goalStreak={finished.goalStreak}
        earned={finished.earned}
        words={finished.words}
        waiting={pro ? 0 : plan.waiting}
        onAgain={onAgain}
        onClose={close}
      />
    );
  }

  return (
    <>
      <TypingView
        clac
        header={
          <div className="flex w-full max-w-3xl items-center gap-4">
            <Button
              variant="ghost"
              onClick={close}
              aria-label="Quitter la révision"
              className="!px-2"
              icon={
                <ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />
              }
            />
            <ProgressBar
              label="Avancement de la révision"
              value={target.length > 0 ? input.length / target.length : 0}
            />
          </div>
        }
        note={
          plan.missed.length > 0 ? (
            <span className="flex flex-wrap items-center justify-center gap-2 font-bold">
              Révision ciblée : {plan.missed.length} mot
              {plan.missed.length > 1 ? "s" : ""} raté
              {plan.missed.length > 1 ? "s" : ""}
              {plan.weak.length > 0 && " et tes touches fragiles"}
            </span>
          ) : (
            <span className="flex flex-wrap items-center justify-center gap-2 font-bold">
              Révision des touches
              {plan.weak.map((k) => (
                <Kbd key={k.key}>{keyLabel(k.key)}</Kbd>
              ))}
            </span>
          )
        }
        status={status}
        live={`${stats.wpm} mpm`}
        target={target}
        input={input}
      />
      <TypingFooter nextChar={target[input.length] ?? null} heatmap={heatmap} />
    </>
  );
}
