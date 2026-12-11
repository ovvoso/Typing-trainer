/**
 * Séance du jour (frappe Pro) : quatre manches courtes choisies par Clac à
 * partir du bilan. Échauffement, duel des touches confondues, mots piégés,
 * puis un sprint avec un objectif de vitesse juste au-dessus de la moyenne.
 */

import { shuffleWords } from "../review/review";
import type { Locale, Text } from "../../shared/i18n";
import type { CoachReport } from "./analysis";

export type RoundId = "warmup" | "duel" | "traps" | "sprint";

export interface Round {
  id: RoundId;
  title: Text;
  /** Défi annoncé par Clac. */
  goal: Text;
  words: string[];
  /** Objectif à atteindre pour gagner l'étoile de la manche. */
  target: { wpm?: number; acc?: number };
}

type Random = () => number;

/** Mots par manche. */
const WARMUP_WORDS = 10;
const DUEL_WORDS = 14;
const TRAP_WORDS = 12;
const SPRINT_WORDS = 16;

function pick(
  pool: readonly string[],
  count: number,
  random: Random,
): string[] {
  if (pool.length === 0) return [];
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(pool[Math.floor(random() * pool.length)] ?? "");
  }
  return shuffleWords(out, random);
}

const label = (key: string, locale: Locale = "fr") => {
  if (locale === "en") return key === " " ? "space" : `“${key}”`;
  return key === " " ? "espace" : `« ${key} »`;
};

/** Mots qui contiennent au moins un des caractères donnés. */
function wordsWith(pool: readonly string[], chars: readonly string[]) {
  return pool.filter((w) => chars.some((c) => w.includes(c)));
}

/**
 * Compose les manches du jour. `pool` : dictionnaire de l'utilisateur ;
 * `missed` : mots ratés à retravailler.
 */
export function dailyPlan(
  report: Readonly<CoachReport>,
  pool: readonly string[],
  missed: readonly string[],
  random: Random = Math.random,
): Round[] {
  const easy = pool.filter((w) => w.length <= 5);
  const base = Math.max(10, report.recentWpm);
  const rounds: Round[] = [
    {
      id: "warmup",
      title: { fr: "Échauffement", en: "Warm-up" },
      goal: {
        fr: "On délie les doigts : des mots courts, sans forcer. Objectif : 95 % de précision.",
        en: "Let's loosen the fingers: short words, no strain. Goal: 95% accuracy.",
      },
      words: pick(easy.length > 0 ? easy : pool, WARMUP_WORDS, random),
      target: { acc: 95 },
    },
  ];

  // Duel : les paires confondues, ou à défaut les touches lentes.
  const pairs = report.confusions.slice(0, 3);
  const duelChars =
    pairs.length > 0
      ? pairs.flatMap((c) => [c.expected, c.typed])
      : report.slowKeys.slice(0, 3).map((k) => k.key);
  const duelPool = wordsWith(
    pool,
    duelChars.map((c) => c.toLowerCase()),
  );
  if (duelPool.length >= 4) {
    const first = pairs[0];
    rounds.push({
      id: "duel",
      title: first
        ? { fr: "Le duel des touches", en: "Key duel" }
        : { fr: "Touches lentes", en: "Slow keys" },
      goal: first
        ? {
            fr: `${label(first.expected)} contre ${label(first.typed)} : chaque touche à sa place ! Objectif : 93 % de précision.`,
            en: `${label(first.expected, "en")} versus ${label(first.typed, "en")}: every key in its place! Goal: 93% accuracy.`,
          }
        : {
            fr: `Tes touches les plus lentes au programme : ${duelChars.map((c) => label(c)).join(", ")}. Objectif : 93 % de précision.`,
            en: `Your slowest keys on the menu: ${duelChars.map((c) => label(c, "en")).join(", ")}. Goal: 93% accuracy.`,
          },
      words: pick(duelPool, DUEL_WORDS, random),
      target: { acc: 93 },
    });
  }

  if (missed.length > 0) {
    const list = missed.slice(0, TRAP_WORDS / 2);
    rounds.push({
      id: "traps",
      title: { fr: "Mots piégés", en: "Tricky words" },
      goal: {
        fr: "Les mots qui t'ont piégé ces derniers jours. Revanche ! Objectif : 90 % de précision.",
        en: "The words that tripped you up lately. Rematch! Goal: 90% accuracy.",
      },
      words: shuffleWords([...list, ...list], random),
      target: { acc: 90 },
    });
  }

  const sprint = Math.round(base + 3);
  rounds.push({
    id: "sprint",
    title: { fr: "Sprint final", en: "Final sprint" },
    goal: {
      fr: `Tout donner ! Dépasse ${String(sprint)} mots par minute avec 90 % de précision.`,
      en: `Give it everything! Beat ${String(sprint)} words per minute with 90% accuracy.`,
    },
    words: pick(easy.length > 0 ? easy : pool, SPRINT_WORDS, random),
    target: { wpm: sprint, acc: 90 },
  });
  return rounds;
}

/** La manche est gagnée si chaque objectif est atteint. */
export function roundWon(
  round: Pick<Round, "target">,
  wpm: number,
  acc: number,
): boolean {
  return (
    (round.target.wpm === undefined || wpm >= round.target.wpm) &&
    (round.target.acc === undefined || acc >= round.target.acc)
  );
}
