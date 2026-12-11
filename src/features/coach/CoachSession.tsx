import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bomb,
  Crosshair,
  Flame,
  Gauge,
  RotateCcw,
  Star,
  Swords,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { goBack, hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { Confetti } from "../../shared/ui/Confetti";
import { ProgressBar } from "../../shared/ui/ProgressBar";
import { heatmapTotals, type Heatmap } from "../keyboard/heatmap";
import { LAYOUTS } from "../keyboard/layout";
import { layoutPreference } from "../keyboard/LayoutContext";
import { learnedPool, usesOnly } from "../lessons/learned";
import { MascotSays } from "../mascot/Mascot";
import { markMastered, wordsToReview } from "../review/missedWords";
import { recordPlay } from "../session/recordPlay";
import { userData } from "../sync/userData";
import { missedWords, selectStats } from "../typing/engine";
import { TypingFooter } from "../typing/TypingFooter";
import { TypingView } from "../typing/TypingView";
import {
  useTypingEngine,
  type EngineConfig,
  type EngineState,
} from "../typing/useTypingEngine";
import { buildReport } from "./analysis";
import { coachTotals } from "./journal";
import { dailyPlan, roundWon, type Round, type RoundId } from "./plan";
import { useT, type Text } from "../../shared/i18n";

interface Props {
  /** La séance du jour est réservée à frappe Pro. */
  pro: boolean;
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  onPlayed: (now: number) => void;
}

interface RoundResult {
  wpm: number;
  acc: number;
  won: boolean;
  xp: number;
}

type Phase =
  | { kind: "intro" }
  | { kind: "play"; index: number }
  | { kind: "result"; index: number }
  | { kind: "done" };

const ROUND_ICONS: Readonly<Record<RoundId, LucideIcon>> = {
  warmup: Flame,
  duel: Swords,
  traps: Bomb,
  sprint: Zap,
};

const ROUND_COLORS: Readonly<Record<RoundId, string>> = {
  warmup: "bg-streak",
  duel: "bg-pink",
  traps: "bg-purple",
  sprint: "bg-info",
};

const WON_LINES: readonly Text[] = [
  {
    fr: "Défi relevé ! Je savais que tu pouvais le faire.",
    en: "Challenge met! I knew you could do it.",
  },
  {
    fr: "Étoile gagnée ! Tes doigts sont en feu.",
    en: "Star earned! Your fingers are on fire.",
  },
  { fr: "Parfait ! On enchaîne ?", en: "Perfect! Shall we keep going?" },
];
const LOST_LINES: readonly Text[] = [
  {
    fr: "Pas cette fois, mais tu progresses. On continue !",
    en: "Not this time, but you're improving. Let's go on!",
  },
  {
    fr: "Presque ! Respire, et attaque la suite avec calme.",
    en: "Almost! Breathe, and take on the next one calmly.",
  },
];

const close = () => {
  goBack(hrefFor("coach"));
};

/** Manches du jour, préparées à partir des données à jour. */
function makePlan(): Round[] | number {
  const data = userData.get();
  const layout = LAYOUTS[layoutPreference.load()];
  const report = buildReport({
    totals: coachTotals(data.coach),
    heatmap: heatmapTotals(data.heatmap),
    daily: data.daily,
    layout,
    now: Date.now(),
  });
  if (!report.ready) return report.missing;
  // Seulement les touches déjà apprises dans le parcours.
  const { keys, capitals, pool } = learnedPool(
    data.lessons,
    layoutPreference.load(),
  );
  const missed = wordsToReview(data.words, 20)
    .map((w) => w.word)
    .filter((word) => usesOnly(word, keys, capitals))
    .slice(0, 6);
  return dailyPlan(report, pool, missed);
}

/** Séance du jour (frappe Pro) : quatre manches, une étoile par défi. */
export function CoachSession(props: Props) {
  const t = useT();
  if (!props.pro) {
    return (
      <Locked
        text={t({
          fr: "La séance du jour fait partie de frappe Pro.",
          en: "Today's session is part of frappe Pro.",
        })}
        href={hrefFor("pro")}
        action={t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
      />
    );
  }
  return <Session {...props} />;
}

function Locked({
  text,
  href,
  action,
}: {
  text: string;
  href: string;
  action: string;
}) {
  return (
    <section className="flex flex-col items-center gap-6 text-center">
      <MascotSays mood="encourage" coach>
        {text}
      </MascotSays>
      <Button
        size="lg"
        onClick={() => {
          navigate(href);
        }}
        autoFocus
      >
        {action}
      </Button>
    </section>
  );
}

function Session({ heatmap, onType, onPlayed }: Omit<Props, "pro">) {
  const t = useT();
  const [attempt, setAttempt] = useState(0);
  const [plan, setPlan] = useState(makePlan);
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [results, setResults] = useState<RoundResult[]>([]);

  if (typeof plan === "number") {
    return (
      <Locked
        text={t({
          fr: `Joue encore ${String(plan)} partie${plan > 1 ? "s" : ""} : je dois d'abord observer ta frappe pour préparer ta séance.`,
          en: `Play ${String(plan)} more game${plan > 1 ? "s" : ""}: I first need to watch your typing to prepare your session.`,
        })}
        href={hrefFor("lessons")}
        action={t({ fr: "Jouer une leçon", en: "Play a lesson" })}
      />
    );
  }

  const restart = () => {
    setPlan(makePlan());
    setResults([]);
    setAttempt(attempt + 1);
    setPhase({ kind: "intro" });
  };

  switch (phase.kind) {
    case "intro":
      return (
        <Intro
          rounds={plan}
          onStart={() => {
            setPhase({ kind: "play", index: 0 });
          }}
        />
      );
    case "play": {
      const round = plan[phase.index];
      if (!round) return null;
      return (
        <RoundPlayer
          key={`${String(attempt)}-${String(phase.index)}`}
          round={round}
          index={phase.index}
          rounds={plan}
          heatmap={heatmap}
          onType={onType}
          onFinish={(result) => {
            setResults([...results, result]);
            setPhase({ kind: "result", index: phase.index });
          }}
          onPlayed={onPlayed}
        />
      );
    }
    case "result": {
      const round = plan[phase.index];
      const result = results[phase.index];
      if (!round || !result) return null;
      const last = phase.index === plan.length - 1;
      return (
        <RoundDone
          round={round}
          result={result}
          last={last}
          onNext={() => {
            setPhase(
              last
                ? { kind: "done" }
                : { kind: "play", index: phase.index + 1 },
            );
          }}
        />
      );
    }
    case "done":
      return <Final rounds={plan} results={results} onAgain={restart} />;
  }
}

function RoundBadge({ id, size = 48 }: { id: RoundId; size?: number }) {
  const Icon = ROUND_ICONS[id];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-2xl text-on-bright ${ROUND_COLORS[id]}`}
      style={{ width: size, height: size }}
    >
      <Icon size={size / 2} aria-hidden="true" />
    </span>
  );
}

function Intro({ rounds, onStart }: { rounds: Round[]; onStart: () => void }) {
  const t = useT();
  return (
    <section className="flex flex-col items-center gap-6">
      <MascotSays mood="wave" coach size={128}>
        {t({
          fr: `Coup de sifflet ! ${String(rounds.length)} manches t'attendent, préparées rien que pour toi.`,
          en: `Whistle! ${String(rounds.length)} rounds await you, prepared just for you.`,
        })}
      </MascotSays>
      <h1 className="text-3xl font-black text-text">
        {t({ fr: "Séance du jour", en: "Today's session" })}
      </h1>
      <ol className="flex w-full max-w-xl flex-col gap-3">
        {rounds.map((round, i) => (
          <li
            key={round.id}
            className="flex animate-slide-up items-center gap-4 rounded-2xl border-2 border-border bg-surface p-4"
            style={{ animationDelay: `${String(200 + i * 120)}ms` }}
          >
            <RoundBadge id={round.id} />
            <span className="flex flex-col">
              <span className="font-black text-text">
                {t({ fr: "Manche", en: "Round" })} {i + 1} · {t(round.title)}
              </span>
              <span className="text-sm font-semibold text-subtle">
                {t(round.goal)}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          variant="secondary"
          size="lg"
          onClick={close}
          icon={<ArrowLeft size={20} aria-hidden="true" />}
        >
          {t({ fr: "Plus tard", en: "Later" })}
        </Button>
        <Button
          size="lg"
          onClick={onStart}
          icon={<ArrowRight size={20} aria-hidden="true" />}
          autoFocus
        >
          {t({ fr: "C'est parti", en: "Let's go" })}
        </Button>
      </div>
    </section>
  );
}

function RoundPlayer({
  round,
  index,
  rounds,
  heatmap,
  onType,
  onFinish,
  onPlayed,
}: {
  round: Round;
  index: number;
  rounds: Round[];
  heatmap: Heatmap;
  onType: (correct: boolean) => void;
  onFinish: (result: RoundResult) => void;
  onPlayed: (now: number) => void;
}) {
  const t = useT();
  const config: EngineConfig = {
    mode: "words",
    amount: round.words.length,
    lang: "fr",
    punctuation: false,
    accents: true,
    numbers: false,
    lesson: {
      keys: "",
      newKeys: "",
      words: true,
      texts: [round.words.join(" ")],
    },
    focus: null,
    session: `coach-${round.id}`,
  };

  const handleFinish = (state: EngineState) => {
    const now = Date.now();
    const { rewards } = recordPlay(state, now, undefined, () => ({}));
    if (round.id === "traps") {
      const still = new Set(missedWords(state));
      userData.set({
        words: markMastered(
          userData.get().words,
          round.words.filter((w) => !still.has(w)),
          now,
        ),
      });
    }
    const { wpm, accuracy } = selectStats(state);
    onPlayed(now);
    onFinish({
      wpm,
      acc: accuracy,
      won: roundWon(round, wpm, accuracy),
      xp: rewards.xp,
    });
  };

  const { target, input, status, stats, reset } = useTypingEngine(config, {
    onType,
    onFinish: handleFinish,
  });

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

  return (
    <>
      <TypingView
        clac
        header={
          <div className="flex w-full max-w-3xl flex-col gap-3">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={close}
                aria-label={t({
                  fr: "Quitter la séance",
                  en: "Quit the session",
                })}
                className="!px-2"
                icon={
                  <ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />
                }
              />
              <ProgressBar
                label={t({
                  fr: "Avancement de la manche",
                  en: "Round progress",
                })}
                value={target.length > 0 ? input.length / target.length : 0}
              />
            </div>
            <ol
              className="flex justify-center gap-2"
              aria-label={t({ fr: "Manches", en: "Rounds" })}
            >
              {rounds.map((r, i) => (
                <li
                  key={r.id}
                  aria-current={i === index ? "step" : undefined}
                  className={`h-2 w-10 rounded-full ${
                    i < index
                      ? "bg-success"
                      : i === index
                        ? ROUND_COLORS[r.id]
                        : "bg-border"
                  }`}
                >
                  <span className="sr-only">
                    {t({
                      fr: `Manche ${String(i + 1)} : ${r.title.fr}`,
                      en: `Round ${String(i + 1)}: ${r.title.en}`,
                    })}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        }
        note={
          <span className="flex items-center justify-center gap-2 font-bold">
            <RoundBadge id={round.id} size={28} />
            {t({
              fr: `Manche ${String(index + 1)} · ${round.title.fr} : ${round.goal.fr}`,
              en: `Round ${String(index + 1)} · ${round.title.en}: ${round.goal.en}`,
            })}
          </span>
        }
        status={status}
        live={`${String(stats.wpm)} ${t({ fr: "mpm", en: "wpm" })}`}
        target={target}
        input={input}
      />
      <TypingFooter nextChar={target[input.length] ?? null} heatmap={heatmap} />
    </>
  );
}

function Tile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <span className="flex min-w-28 flex-col items-center gap-1 rounded-2xl border-2 border-border bg-surface px-4 py-3">
      {icon}
      <span className="text-2xl font-black text-text">{value}</span>
      <span className="text-xs font-extrabold text-subtle uppercase">
        {label}
      </span>
    </span>
  );
}

function RoundDone({
  round,
  result,
  last,
  onNext,
}: {
  round: Round;
  result: RoundResult;
  last: boolean;
  onNext: () => void;
}) {
  const t = useT();
  const [line] = useState(() => {
    const lines = result.won ? WON_LINES : LOST_LINES;
    return (
      lines[Math.floor(Math.random() * lines.length)] ?? { fr: "", en: "" }
    );
  });
  return (
    <section className="flex flex-col items-center gap-6 text-center">
      <Star
        size={88}
        aria-hidden="true"
        className={`animate-pop ${result.won ? "fill-accent text-accent" : "fill-border text-border"}`}
      />
      <h1 className="text-3xl font-black text-text">
        {t(
          result.won
            ? {
                fr: `${round.title.fr} : étoile gagnée !`,
                en: `${round.title.en}: star earned!`,
              }
            : {
                fr: `${round.title.fr} : défi manqué`,
                en: `${round.title.en}: challenge missed`,
              },
        )}
      </h1>
      <MascotSays mood={result.won ? "cheer" : "encourage"} coach>
        {t(line)}
      </MascotSays>
      <div className="flex flex-wrap justify-center gap-3">
        <Tile
          icon={<Gauge size={22} aria-hidden="true" className="text-info" />}
          label={t({ fr: "mots / min", en: "words / min" })}
          value={String(result.wpm)}
        />
        <Tile
          icon={
            <Crosshair size={22} aria-hidden="true" className="text-success" />
          }
          label={t({ fr: "précision", en: "accuracy" })}
          value={t({
            fr: `${String(result.acc)} %`,
            en: `${String(result.acc)}%`,
          })}
        />
        {result.xp > 0 && (
          <Tile
            icon={<Zap size={22} aria-hidden="true" className="text-xp-ink" />}
            label="XP"
            value={`+${String(result.xp)}`}
          />
        )}
      </div>
      <Button
        size="lg"
        onClick={onNext}
        icon={<ArrowRight size={20} aria-hidden="true" />}
        autoFocus
      >
        {last
          ? t({ fr: "Voir le bilan", en: "See the results" })
          : t({ fr: "Manche suivante", en: "Next round" })}
      </Button>
    </section>
  );
}

function Final({
  rounds,
  results,
  onAgain,
}: {
  rounds: Round[];
  results: RoundResult[];
  onAgain: () => void;
}) {
  const t = useT();
  const stars = results.filter((r) => r.won).length;
  const xp = results.reduce((a, r) => a + r.xp, 0);
  const great = stars >= Math.ceil(rounds.length / 2);
  return (
    <section className="flex flex-col items-center gap-6 text-center">
      {great && <Confetti />}
      <div
        className="flex gap-2"
        role="img"
        aria-label={t({
          fr: `${String(stars)} étoile${stars > 1 ? "s" : ""} sur ${String(rounds.length)}`,
          en: `${String(stars)} star${stars > 1 ? "s" : ""} out of ${String(rounds.length)}`,
        })}
      >
        {rounds.map((r, i) => (
          <Star
            key={r.id}
            size={56}
            aria-hidden="true"
            className={`animate-pop ${results[i]?.won === true ? "fill-accent text-accent" : "fill-border text-border"}`}
            style={{ animationDelay: `${String(200 + i * 200)}ms` }}
          />
        ))}
      </div>
      <h1 className="text-3xl font-black text-text">
        {stars === rounds.length
          ? t({ fr: "Séance parfaite !", en: "Perfect session!" })
          : great
            ? t({ fr: "Belle séance !", en: "Great session!" })
            : t({ fr: "Séance terminée", en: "Session complete" })}
      </h1>
      <MascotSays mood={great ? "cheer" : "encourage"} coach>
        {stars === rounds.length
          ? t({
              fr: "Toutes les étoiles ! Tu es mon meilleur élève, reviens demain pour une nouvelle séance.",
              en: "All the stars! You're my best student, come back tomorrow for a new session.",
            })
          : great
            ? t({
                fr: "Du beau travail ! Demain, on va chercher les étoiles qui manquent.",
                en: "Great work! Tomorrow, we'll go get the missing stars.",
              })
            : t({
                fr: "Chaque séance te rend plus fort. Reviens demain, je t'en prépare une nouvelle.",
                en: "Every session makes you stronger. Come back tomorrow, I'll prepare a new one.",
              })}
      </MascotSays>
      {xp > 0 && (
        <span className="flex animate-pop items-center gap-2 rounded-full bg-purple/15 px-4 py-1.5 text-lg font-black text-xp-ink">
          <Zap size={22} aria-hidden="true" className="fill-xp-ink" />+{xp} XP
        </span>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          variant="secondary"
          size="lg"
          onClick={onAgain}
          icon={<RotateCcw size={20} aria-hidden="true" />}
        >
          {t({ fr: "Rejouer", en: "Play again" })}
        </Button>
        <Button
          size="lg"
          onClick={() => {
            navigate(hrefFor("coach"), true);
          }}
          icon={<ArrowRight size={20} aria-hidden="true" />}
          autoFocus
        >
          {t({ fr: "Retour au coach", en: "Back to the coach" })}
        </Button>
      </div>
    </section>
  );
}
