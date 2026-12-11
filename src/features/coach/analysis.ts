/**
 * Le coach Clac : analyse des habitudes de frappe sur de nombreux aspects
 * (précision, vitesse, rythme, endurance, doigts, confusions, touches
 * lentes, majuscules, accents, chiffres et symboles, corrections,
 * concentration, assiduité, progression). Tout est calculé dans le
 * navigateur, à partir des données déjà enregistrées : aucune IA, aucun
 * serveur, aucun coût.
 */

import { dayKey, shiftDays } from "../../shared/day";
import { dayMs, type DailyState } from "../goals/daily";
import type { Heatmap } from "../keyboard/heatmap";
import {
  FINGER_LABELS,
  strokeFor,
  type Finger,
  type Layout,
} from "../keyboard/layout";
import type { Locale, Text } from "../../shared/i18n";
import type { ClassStat } from "../typing/habits";
import type { CoachTotals, Session } from "./journal";

export type AspectId =
  | "accuracy"
  | "speed"
  | "rhythm"
  | "endurance"
  | "fingers"
  | "confusions"
  | "slowKeys"
  | "capitals"
  | "accents"
  | "symbols"
  | "corrections"
  | "focus"
  | "habit"
  | "progress";

/** Niveau d'un aspect : point fort, correct, à travailler. */
export type Level = "top" | "good" | "work";

export interface Aspect {
  id: AspectId;
  title: Text;
  /** De 0 à 100. */
  score: number;
  level: Level;
  /** Valeur mesurée, affichée en gros (« 96 % », « 34 mpm »…). */
  value: Text;
  /** Conseil ou bravo de Clac, en une ou deux phrases. */
  advice: Text;
}

export type ConfusionKind =
  "accent" | "capital" | "neighbor" | "sameFinger" | "mirror" | "other";

export interface Confusion {
  expected: string;
  typed: string;
  count: number;
  kind: ConfusionKind;
  /** Doigt qui doit taper la touche attendue, s'il est connu. */
  finger: Finger | null;
  advice: Text;
}

export interface FingerStat {
  finger: Finger;
  attempts: number;
  /** Taux d'erreur, de 0 à 1. */
  errorRate: number;
  /** Temps moyen avant une frappe juste (ms), ou `null`. */
  ms: number | null;
}

export interface SlowKey {
  key: string;
  /** Temps moyen avant une frappe juste (ms). */
  ms: number;
}

export interface CoachReport {
  /** Assez de parties pour un bilan fiable. */
  ready: boolean;
  /** Parties encore nécessaires avant le premier bilan. */
  missing: number;
  /** Forme du jour, de 0 à 100 (moyenne des aspects). */
  form: number;
  /** Phrase d'accueil de Clac. */
  headline: Text;
  /** Du plus faible au plus fort. */
  aspects: Aspect[];
  confusions: Confusion[];
  fingers: FingerStat[];
  slowKeys: SlowKey[];
  /** Vitesse moyenne récente (pour fixer l'objectif du sprint). */
  recentWpm: number;
}

/** Parties nécessaires avant un premier bilan. */
export const MIN_SESSIONS = 3;
/** Parties récentes prises en compte. */
const RECENT = 10;
/** Essais minimaux pour juger une touche, un doigt ou une famille. */
const MIN_ATTEMPTS = 12;
const MIN_TIMED = 8;

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const average = (values: readonly number[]) =>
  values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;

function levelOf(score: number): Level {
  return score >= 80 ? "top" : score >= 55 ? "good" : "work";
}

function aspect(
  id: AspectId,
  title: Text,
  score: number,
  value: Text,
  advice: Readonly<Record<Level, Text>>,
): Aspect {
  const s = clamp(score);
  const level = levelOf(s);
  return { id, title, score: s, level, value, advice: advice[level] };
}

/** Texte construit de la même façon dans chaque langue. */
const both = (make: (locale: Locale) => string): Text => ({
  fr: make("fr"),
  en: make("en"),
});
/** Texte identique dans les deux langues (symboles, nombres). */
const same = (text: string): Text => ({ fr: text, en: text });
const pct = (n: number): Text => ({
  fr: `${String(Math.round(n))} %`,
  en: `${String(Math.round(n))}%`,
});
const wpmText = (text: string): Text => ({
  fr: `${text} mpm`,
  en: `${text} wpm`,
});
const label = (key: string, locale: Locale = "fr") =>
  key === " " ? (locale === "en" ? "space" : "espace") : key;

// ---------------------------------------------------------------------------
// Confusions
// ---------------------------------------------------------------------------

interface Position {
  row: number;
  col: number;
}

const positions = new WeakMap<Layout, Map<string, Position>>();

/** Position (rangée, colonne décalée) de chaque touche de la disposition. */
function positionOf(id: string, layout: Layout): Position | undefined {
  let map = positions.get(layout);
  if (!map) {
    map = new Map();
    layout.rows.forEach((row, r) => {
      const offset = layout.offsets?.[r] ?? r * 0.5;
      row.forEach((key, c) => map?.set(key.id, { row: r, col: c + offset }));
    });
    positions.set(layout, map);
  }
  return map.get(id);
}

/** Lettre sans accent (« é » → « e »). */
function base(char: string): string {
  return char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function mirrorOf(finger: Finger): Finger | null {
  if (finger === "thumb") return null;
  return (
    finger.startsWith("left")
      ? finger.replace("left", "right")
      : finger.replace("right", "left")
  ) as Finger;
}

export function classifyConfusion(
  expected: string,
  typed: string,
  layout: Layout,
): { kind: ConfusionKind; finger: Finger | null } {
  const want = strokeFor(expected, layout);
  const got = strokeFor(typed, layout);
  const finger = want?.key.finger ?? null;
  if (expected !== typed && expected.toLowerCase() === typed.toLowerCase()) {
    return { kind: "capital", finger };
  }
  if (base(expected) === base(typed)) return { kind: "accent", finger };
  if (!want || !got) return { kind: "other", finger };
  if (want.key.id === got.key.id) return { kind: "capital", finger };
  const a = positionOf(want.key.id, layout);
  const b = positionOf(got.key.id, layout);
  if (want.key.finger === got.key.finger) {
    return { kind: "sameFinger", finger };
  }
  if (
    a &&
    b &&
    Math.abs(a.row - b.row) <= 1 &&
    Math.abs(a.col - b.col) <= 1.5
  ) {
    return { kind: "neighbor", finger };
  }
  if (mirrorOf(want.key.finger) === got.key.finger) {
    return { kind: "mirror", finger };
  }
  return { kind: "other", finger };
}

function confusionAdvice(c: Omit<Confusion, "advice">): Text {
  return both((locale) =>
    locale === "en" ? confusionAdviceEn(c) : confusionAdviceFr(c),
  );
}

function confusionAdviceEn(c: Omit<Confusion, "advice">): string {
  const want = label(c.expected, "en");
  const got = label(c.typed, "en");
  const finger = c.finger ? FINGER_LABELS[c.finger].en : null;
  switch (c.kind) {
    case "accent":
      return `You type “${got}” instead of “${want}”: check the accent before you press, then keep the right move.`;
    case "capital":
      return c.expected === c.expected.toUpperCase()
        ? `The capital of “${want}” slips away: hold Shift with the other hand until the key is down.`
        : `A capital sneaks in instead of “${want}”: release Shift right after the letter.`;
    case "neighbor":
      return `“${got}” is next to “${want}”: ${finger ? `your ${finger} aims` : "you aim"} slightly off. Slow down on this key and hit it in the center.`;
    case "sameFinger":
      return `${finger ? `Your ${finger}` : "The same finger"} types “${want}” and “${got}”: it slides onto the wrong key of its column. Bring it back to its home key after each press.`;
    case "mirror":
      return `“${got}” is the mirror of “${want}” on the other hand: your hands swap. Think “${c.finger?.startsWith("left") ? "left" : "right"} hand” before you press.`;
    case "other":
      return `You type “${got}” instead of “${want}”. Type the pair slowly a few times to lock in the right key.`;
  }
}

function confusionAdviceFr(c: Omit<Confusion, "advice">): string {
  const want = label(c.expected);
  const got = label(c.typed);
  const finger = c.finger ? FINGER_LABELS[c.finger].fr : null;
  switch (c.kind) {
    case "accent":
      return `Tu tapes « ${got} » au lieu de « ${want} » : regarde bien l'accent avant de frapper, puis garde le bon geste.`;
    case "capital":
      return c.expected === c.expected.toUpperCase()
        ? `La majuscule de « ${want} » t'échappe : tiens Maj de l'autre main jusqu'au bout de la frappe.`
        : `Une majuscule s'invite à la place de « ${want} » : relâche bien Maj juste après la lettre.`;
    case "neighbor":
      return `« ${got} » est la voisine de « ${want} » : ${finger ? `ton ${finger} vise` : "tu vises"} un peu à côté. Ralentis sur cette touche et frappe-la au centre.`;
    case "sameFinger":
      return `${finger ? `Ton ${finger}` : "Le même doigt"} tape « ${want} » et « ${got} » : il glisse sur la mauvaise touche de sa colonne. Ramène-le sur sa position de repos après chaque frappe.`;
    case "mirror":
      return `« ${got} » est l'image de « ${want} » sur l'autre main : tes mains s'inversent. Pense « main ${c.finger?.startsWith("left") ? "gauche" : "droite"} » avant de frapper.`;
    case "other":
      return `Tu tapes « ${got} » au lieu de « ${want} ». Tape quelques fois la paire lentement pour fixer la bonne touche.`;
  }
}

function topConfusions(
  totals: CoachTotals,
  layout: Layout,
  limit = 6,
): Confusion[] {
  return Object.entries(totals.confusions)
    .filter(([pair, count]) => Array.from(pair).length === 2 && count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([pair, count]) => {
      const [expected = "", typed = ""] = Array.from(pair);
      const { kind, finger } = classifyConfusion(expected, typed, layout);
      const c = { expected, typed, count, kind, finger };
      return { ...c, advice: confusionAdvice(c) };
    });
}

// ---------------------------------------------------------------------------
// Doigts et touches lentes
// ---------------------------------------------------------------------------

export function fingerStats(
  heatmap: Readonly<Heatmap>,
  totals: CoachTotals,
  layout: Layout,
): FingerStat[] {
  const acc = new Map<
    Finger,
    { attempts: number; errors: number; n: number; ms: number }
  >();
  for (const [key, stat] of Object.entries(heatmap)) {
    const finger = strokeFor(key, layout)?.key.finger;
    if (!finger) continue;
    const cur = acc.get(finger) ?? { attempts: 0, errors: 0, n: 0, ms: 0 };
    cur.attempts += stat.attempts;
    cur.errors += stat.errors;
    const timing = totals.timing[key];
    if (timing) {
      cur.n += timing.n;
      cur.ms += timing.ms;
    }
    acc.set(finger, cur);
  }
  return [...acc.entries()]
    .filter(([, s]) => s.attempts >= MIN_ATTEMPTS)
    .map(([finger, s]) => ({
      finger,
      attempts: s.attempts,
      errorRate: s.errors / s.attempts,
      ms: s.n >= MIN_TIMED ? Math.round(s.ms / s.n) : null,
    }))
    .sort((a, b) => b.errorRate - a.errorRate);
}

export function slowKeys(totals: CoachTotals, limit = 5): SlowKey[] {
  return Object.entries(totals.timing)
    .filter(([key, t]) => t.n >= MIN_TIMED && key !== " ")
    .map(([key, t]) => ({ key, ms: Math.round(t.ms / t.n) }))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, limit);
}

function meanKeyMs(totals: CoachTotals): number | null {
  let n = 0;
  let ms = 0;
  for (const t of Object.values(totals.timing)) {
    n += t.n;
    ms += t.ms;
  }
  return n >= MIN_TIMED ? ms / n : null;
}

// ---------------------------------------------------------------------------
// Aspects
// ---------------------------------------------------------------------------

function classAspect(
  id: "capitals" | "accents" | "symbols",
  stats: readonly (ClassStat | undefined)[],
  lower: ClassStat | undefined,
): Aspect | null {
  const attempts = stats.reduce((a, s) => a + (s?.attempts ?? 0), 0);
  if (attempts < MIN_ATTEMPTS) return null;
  const errors = stats.reduce((a, s) => a + (s?.errors ?? 0), 0);
  const rate = errors / attempts;
  const n = stats.reduce((a, s) => a + (s?.n ?? 0), 0);
  const ms = stats.reduce((a, s) => a + (s?.ms ?? 0), 0);
  // Temps par rapport aux lettres simples : 1 = aussi rapide.
  const slow =
    n >= MIN_TIMED && lower && lower.n >= MIN_TIMED
      ? ms / n / (lower.ms / lower.n)
      : 1;
  const score = 100 - rate * 400 - Math.max(0, slow - 1.3) * 40;
  const value = pct((1 - rate) * 100);
  if (id === "capitals") {
    return aspect(id, { fr: "Majuscules", en: "Capitals" }, score, value, {
      top: {
        fr: "Tes majuscules sont nettes : Maj et la lettre partent ensemble.",
        en: "Your capitals are clean: Shift and the letter go together.",
      },
      good: {
        fr: "Majuscules correctes. Pour gagner du temps, tiens Maj avec l'auriculaire de l'autre main.",
        en: "Capitals are fine. To save time, hold Shift with the pinky of the other hand.",
      },
      work: {
        fr: "Les majuscules te freinent : Maj avec la main opposée, appuie, frappe, relâche. Lentement d'abord.",
        en: "Capitals slow you down: Shift with the opposite hand, hold, press, release. Slowly at first.",
      },
    });
  }
  if (id === "accents") {
    return aspect(id, { fr: "Accents", en: "Accents" }, score, value, {
      top: {
        fr: "é, è, à, ç : tu les maîtrises comme un pro de la langue française.",
        en: "é, è, à, ç: you handle them like a pro.",
      },
      good: {
        fr: "Les accents passent bien. Garde l'œil sur é et è, les plus souvent confondus.",
        en: "Accents go well. Keep an eye on é and è, the most often confused.",
      },
      work: {
        fr: "Les accents te coûtent des fautes : apprends leur place par cœur, ils reviennent dans presque chaque phrase.",
        en: "Accents cost you mistakes: learn where they are by heart, they come back in almost every French sentence.",
      },
    });
  }
  return aspect(
    id,
    { fr: "Chiffres et symboles", en: "Numbers and symbols" },
    score,
    value,
    {
      top: {
        fr: "Chiffres et ponctuation : précision de comptable !",
        en: "Numbers and punctuation: accountant-level accuracy!",
      },
      good: {
        fr: "Chiffres et symboles corrects. Les leçons « Chiffres » et « Symboles » te rendront encore plus sûr.",
        en: "Numbers and symbols are fine. The Numbers and Symbols lessons will make you even surer.",
      },
      work: {
        fr: "Chiffres et symboles sont ton point faible : refais les chapitres qui leur sont consacrés.",
        en: "Numbers and symbols are your weak spot: redo the chapters about them.",
      },
    },
  );
}

function daysPracticed(daily: DailyState, now: number): number {
  let days = 0;
  for (let i = 0; i < 7; i++) {
    if (dayMs(daily.days[dayKey(shiftDays(now, -i))]) > 0) days++;
  }
  return days;
}

export function buildReport(input: {
  totals: CoachTotals;
  heatmap: Readonly<Heatmap>;
  daily: DailyState;
  layout: Layout;
  now: number;
}): CoachReport {
  const { totals, heatmap, daily, layout, now } = input;
  const sessions = totals.sessions;
  const recent = sessions.slice(-RECENT);
  const confusions = topConfusions(totals, layout);
  const fingers = fingerStats(heatmap, totals, layout);
  const slow = slowKeys(totals);
  const recentWpm = Math.round(average(recent.map((s) => s.wpm)));

  if (sessions.length < MIN_SESSIONS) {
    return {
      ready: false,
      missing: MIN_SESSIONS - sessions.length,
      form: 0,
      headline: {
        fr: "Joue encore quelques parties : j'observe ta frappe pour te préparer un vrai bilan.",
        en: "Play a few more games: I'm watching your typing to prepare a real report.",
      },
      aspects: [],
      confusions,
      fingers,
      slowKeys: slow,
      recentWpm,
    };
  }

  const aspects: Aspect[] = [];
  const acc = average(recent.map((s) => s.acc));
  aspects.push(
    aspect(
      "accuracy",
      { fr: "Précision", en: "Accuracy" },
      ((acc - 85) / 14) * 100,
      pct(acc),
      {
        top: {
          fr: "Précision de sniper ! Tu peux te permettre d'accélérer un peu.",
          en: "Sniper accuracy! You can afford to speed up a little.",
        },
        good: {
          fr: "Bonne précision. Vise 97 % : chaque faute coûte plus cher que la vitesse ne rapporte.",
          en: "Good accuracy. Aim for 97%: each mistake costs more than speed brings.",
        },
        work: {
          fr: "Trop de fautes : ralentis de 20 %, la vitesse reviendra toute seule avec la justesse.",
          en: "Too many mistakes: slow down by 20%, speed will come back on its own with accuracy.",
        },
      },
    ),
  );

  aspects.push(
    aspect(
      "speed",
      { fr: "Vitesse", en: "Speed" },
      (recentWpm / 60) * 100,
      wpmText(String(recentWpm)),
      {
        top: {
          fr: "Tu tapes plus vite que la plupart des gens au bureau. Impressionnant !",
          en: "You type faster than most people at the office. Impressive!",
        },
        good: {
          fr: "Belle allure. Le cap des 40 mots par minute ouvre les portes des métiers de bureau.",
          en: "Nice pace. The 40 words per minute mark opens the doors of office jobs.",
        },
        work: {
          fr: "La vitesse viendra : garde les yeux sur l'écran et laisse les doigts trouver les touches.",
          en: "Speed will come: keep your eyes on the screen and let your fingers find the keys.",
        },
      },
    ),
  );

  const steady = average(recent.map((s) => s.steady));
  aspects.push(
    aspect("rhythm", { fr: "Rythme", en: "Rhythm" }, steady, pct(steady), {
      top: {
        fr: "Un rythme de métronome : régulier, fluide, efficace.",
        en: "Metronome rhythm: steady, smooth, efficient.",
      },
      good: {
        fr: "Rythme correct. Évite les accélérations suivies d'arrêts : la régularité paie.",
        en: "Decent rhythm. Avoid bursts followed by stops: steadiness pays off.",
      },
      work: {
        fr: "Ton rythme fait des montagnes russes. Tape plus lentement mais sans t'arrêter, comme une musique.",
        en: "Your rhythm is a roller coaster. Type slower but without stopping, like music.",
      },
    }),
  );

  const long = recent.filter((s) => s.ms >= 20_000 && s.first > 0);
  if (long.length >= 2) {
    const ratio = average(long.map((s) => s.last / s.first));
    aspects.push(
      aspect(
        "endurance",
        { fr: "Endurance", en: "Endurance" },
        ((ratio - 0.8) / 0.25) * 100,
        both(
          (l) =>
            `${ratio >= 1 ? "+" : "−"}${String(Math.abs(Math.round((ratio - 1) * 100)))}${l === "en" ? "%" : " %"}`,
        ),
        {
          top: {
            fr: "Tu finis aussi fort que tu commences, voire plus : quelle endurance !",
            en: "You finish as strong as you start, or stronger: what stamina!",
          },
          good: {
            fr: "Tu ralentis un peu en fin de partie. Respire, relâche les épaules et garde le tempo.",
            en: "You slow down a bit at the end. Breathe, relax your shoulders and keep the tempo.",
          },
          work: {
            fr: "Tu t'essouffles en fin de partie : fais des pauses entre les séances et des parties plus longues petit à petit.",
            en: "You run out of steam at the end: take breaks between sessions and make games longer little by little.",
          },
        },
      ),
    );
  }

  const worst = fingers[0];
  if (worst && fingers.length >= 3) {
    const mean =
      fingers.reduce((a, f) => a + f.errorRate * f.attempts, 0) /
      fingers.reduce((a, f) => a + f.attempts, 0);
    const name = FINGER_LABELS[worst.finger];
    const capital = (text: string) =>
      text.charAt(0).toUpperCase() + text.slice(1);
    aspects.push(
      aspect(
        "fingers",
        { fr: "Doigts", en: "Fingers" },
        100 - worst.errorRate * 600 - Math.max(0, worst.errorRate - mean) * 400,
        { fr: capital(name.fr), en: capital(name.en) },
        {
          top: {
            fr: "Tous tes doigts travaillent bien ensemble : belle équipe !",
            en: "All your fingers work well together: great team!",
          },
          good: {
            fr: `Ton ${name.fr} est le moins précis de l'équipe. Un peu de révision ciblée et il rattrapera les autres.`,
            en: `Your ${name.en} is the least accurate of the team. A bit of targeted review and it will catch up.`,
          },
          work: {
            fr: `Ton ${name.fr} rate souvent sa cible : vérifie qu'il revient sur sa touche de repos et qu'il tape bien ses touches à lui.`,
            en: `Your ${name.en} often misses: check it comes back to its home key and only types its own keys.`,
          },
        },
      ),
    );
  }

  const attempts = Object.values(heatmap).reduce((a, s) => a + s.attempts, 0);
  if (attempts >= 100) {
    const top = confusions[0];
    const confused = top ? (top.count / attempts) * 1000 : 0;
    aspects.push(
      aspect(
        "confusions",
        { fr: "Confusions", en: "Mix-ups" },
        100 - confused * 12,
        top
          ? both((l) => `${label(top.expected, l)} ↔ ${label(top.typed, l)}`)
          : { fr: "Aucune", en: "None" },
        {
          top: {
            fr: "Pas de confusion qui revient : tes doigts savent où aller.",
            en: "No recurring mix-up: your fingers know where to go.",
          },
          good: top
            ? {
                fr: `Tu confonds parfois « ${label(top.expected)} » et « ${label(top.typed)} ». ${top.advice.fr}`,
                en: `You sometimes mix up “${label(top.expected, "en")}” and “${label(top.typed, "en")}”. ${top.advice.en}`,
              }
            : { fr: "Peu de confusions.", en: "Few mix-ups." },
          work: top
            ? {
                fr: `« ${label(top.expected)} » et « ${label(top.typed)} » se mélangent souvent. ${top.advice.fr}`,
                en: `“${label(top.expected, "en")}” and “${label(top.typed, "en")}” often get mixed up. ${top.advice.en}`,
              }
            : { fr: "Beaucoup de confusions.", en: "Lots of mix-ups." },
        },
      ),
    );
  }

  const mean = meanKeyMs(totals);
  const slowest = slow[0];
  if (mean !== null && slowest) {
    const ratio = average(slow.slice(0, 3).map((k) => k.ms)) / mean;
    aspects.push(
      aspect(
        "slowKeys",
        { fr: "Touches lentes", en: "Slow keys" },
        100 - (ratio - 1.2) * 90,
        same(
          slow
            .slice(0, 3)
            .map((k) => label(k.key))
            .join(" · "),
        ),
        {
          top: {
            fr: "Aucune touche ne te fait hésiter : tout est automatique.",
            en: "No key makes you hesitate: it's all automatic.",
          },
          good: {
            fr: `Tu hésites un peu sur « ${label(slowest.key)} ». Quelques répétitions et ce sera un réflexe.`,
            en: `You hesitate a little on “${label(slowest.key)}”. A few repetitions and it'll be a reflex.`,
          },
          work: {
            fr: `« ${label(slowest.key)} » te demande ${String(slowest.ms)} ms, bien plus que les autres touches : entraîne-la jusqu'à ne plus la chercher.`,
            en: `“${label(slowest.key)}” takes you ${String(slowest.ms)} ms, much more than other keys: practice it until you stop searching for it.`,
          },
        },
      ),
    );
  }

  const classes = totals.classes;
  const lower = classes.lower;
  for (const item of [
    classAspect("capitals", [classes.upper], lower),
    classAspect("accents", [classes.accent], lower),
    classAspect("symbols", [classes.digit, classes.punct], lower),
  ]) {
    if (item) aspects.push(item);
  }

  const errors = recent.reduce((a, s) => a + s.errors, 0);
  const backspaces = recent.reduce((a, s) => a + s.backspaces, 0);
  if (errors >= 5) {
    const ratio = backspaces / errors;
    aspects.push(
      aspect(
        "corrections",
        { fr: "Corrections", en: "Corrections" },
        100 - Math.abs(Math.log(Math.max(ratio, 0.05))) * 70,
        pct(ratio * 100),
        {
          top: {
            fr: "Tu corriges tes fautes au bon moment, sans t'acharner. Parfait.",
            en: "You fix your mistakes at the right time, without overdoing it. Perfect.",
          },
          good:
            ratio < 1
              ? {
                  fr: "Tu laisses passer quelques fautes : un petit retour arrière dès que tu sens l'erreur.",
                  en: "You let a few mistakes through: a quick backspace as soon as you feel the error.",
                }
              : {
                  fr: "Tu effaces parfois plus que nécessaire : corrige juste la lettre fausse et repars.",
                  en: "You sometimes delete more than needed: fix just the wrong letter and move on.",
                },
          work:
            ratio < 1
              ? {
                  fr: "Beaucoup de fautes restent dans le texte : au travail, chaque coquille compte. Corrige dès que tu la vois.",
                  en: "Many mistakes stay in the text: at work, every typo counts. Fix it as soon as you see it.",
                }
              : {
                  fr: "Tu effaces beaucoup : c'est le signe d'hésitations. Ralentis pour taper juste du premier coup.",
                  en: "You delete a lot: a sign of hesitation. Slow down to type right the first time.",
                },
        },
      ),
    );
  }

  const minutes = recent.reduce((a, s) => a + s.ms, 0) / 60_000;
  if (minutes >= 1) {
    const perMinute = recent.reduce((a, s) => a + s.pauses, 0) / minutes;
    aspects.push(
      aspect(
        "focus",
        { fr: "Concentration", en: "Focus" },
        100 - perMinute * 30,
        {
          fr: `${perMinute.toFixed(1).replace(".", ",")} pause/min`,
          en: `${perMinute.toFixed(1)} pauses/min`,
        },
        {
          top: {
            fr: "Aucune pause pendant la frappe : concentration maximale !",
            en: "No pauses while typing: maximum focus!",
          },
          good: {
            fr: "Quelques arrêts pendant la frappe. Lis le mot suivant pendant que tu tapes le mot en cours.",
            en: "A few stops while typing. Read the next word while you type the current one.",
          },
          work: {
            fr: "Tu t'arrêtes souvent : coupe les notifications et lis un mot d'avance pour garder le fil.",
            en: "You stop often: turn off notifications and read one word ahead to keep the flow.",
          },
        },
      ),
    );
  }

  const days = daysPracticed(daily, now);
  aspects.push(
    aspect(
      "habit",
      { fr: "Assiduité", en: "Consistency" },
      (days / 5) * 100,
      { fr: `${String(days)} j / 7`, en: `${String(days)} d / 7` },
      {
        top: {
          fr: "Tu t'entraînes presque tous les jours : c'est le vrai secret des champions.",
          en: "You practice almost every day: that's the real secret of champions.",
        },
        good: {
          fr: "Bon rythme d'entraînement. Dix minutes chaque jour valent mieux qu'une heure le dimanche.",
          en: "Good practice routine. Ten minutes every day beat an hour on Sunday.",
        },
        work: {
          fr: "Reviens un peu chaque jour : la mémoire des doigts se construit par petites touches régulières.",
          en: "Come back a little every day: finger memory is built in small, regular touches.",
        },
      },
    ),
  );

  if (sessions.length >= 6) {
    const last = sessions.slice(-5);
    const before = sessions.slice(-10, -5);
    const delta =
      average(last.map((s) => s.wpm)) - average(before.map((s) => s.wpm));
    aspects.push(
      aspect(
        "progress",
        { fr: "Progression", en: "Progress" },
        55 + delta * 9,
        wpmText(
          `${delta >= 0 ? "+" : "−"}${String(Math.abs(Math.round(delta)))}`,
        ),
        {
          top: {
            fr: "Tu progresses à vue d'œil : tes dernières parties sont nettement plus rapides !",
            en: "You're improving fast: your latest games are clearly quicker!",
          },
          good: {
            fr: "Tu tiens ton niveau. Pour passer un cap, essaie un défi légendaire ou le test certifié.",
            en: "You're holding your level. To level up, try a legendary challenge or the certified test.",
          },
          work: {
            fr: "Petit coup de mou ces derniers temps : une séance du jour bien ciblée va te relancer.",
            en: "A bit of a slump lately: a well-targeted daily session will get you going again.",
          },
        },
      ),
    );
  }

  aspects.sort((a, b) => a.score - b.score);
  const form = clamp(average(aspects.map((a) => a.score)));
  const weakest = aspects[0];
  const best = aspects[aspects.length - 1];
  const headline: Text =
    form >= 80
      ? {
          fr: `En pleine forme ! Ton point fort : ${best?.title.fr.toLowerCase() ?? "tout"}. On vise encore plus haut ?`,
          en: `In great shape! Your strong point: ${best?.title.en.toLowerCase() ?? "everything"}. Shall we aim even higher?`,
        }
      : form >= 55
        ? {
            fr: `Belle forme ! Aujourd'hui, on travaille ${weakest ? `ton point faible : ${weakest.title.fr.toLowerCase()}` : "ensemble"}.`,
            en: `Good shape! Today we work on ${weakest ? `your weak point: ${weakest.title.en.toLowerCase()}` : "it together"}.`,
          }
        : {
            fr: `On a du pain sur la planche, et c'est tant mieux : chaque séance va compter. Priorité : ${weakest?.title.fr.toLowerCase() ?? "la régularité"}.`,
            en: `We have work to do, and that's good news: every session will count. Priority: ${weakest?.title.en.toLowerCase() ?? "consistency"}.`,
          };

  return {
    ready: true,
    missing: 0,
    form,
    headline,
    aspects,
    confusions,
    fingers,
    slowKeys: slow,
    recentWpm,
  };
}

// ---------------------------------------------------------------------------
// Conseil de fin de partie
// ---------------------------------------------------------------------------

export type TipTone = "bravo" | "tip";

export interface CoachTip {
  tone: TipTone;
  text: Text;
  /** Paire de touches à montrer (attendue, tapée), si le conseil en parle. */
  keys?: { expected: string; typed: string };
}

/**
 * Un seul conseil après une partie : le plus utile, d'après cette partie et
 * les précédentes. Gratuit pour tous.
 */
export function quickTip(input: {
  session: Session;
  /** Confusions de cette partie. */
  confusions: Readonly<Record<string, number>>;
  /** Parties précédentes (sans celle-ci). */
  previous: readonly Session[];
  layout: Layout;
}): CoachTip {
  const { session, confusions, previous, layout } = input;
  const best = Math.max(0, ...previous.map((s) => s.wpm));
  const avgWpm = average(previous.slice(-RECENT).map((s) => s.wpm));
  const avgAcc = average(previous.slice(-RECENT).map((s) => s.acc));

  if (previous.length >= 3 && session.wpm > best && session.acc >= 90) {
    return {
      tone: "bravo",
      text: {
        fr: `Nouveau record : ${String(session.wpm)} mots par minute ! Tes doigts s'envolent.`,
        en: `New record: ${String(session.wpm)} words per minute! Your fingers are flying.`,
      },
    };
  }

  const top = Object.entries(confusions)
    .filter(([pair]) => Array.from(pair).length === 2)
    .sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) {
    const [expected = "", typed = ""] = Array.from(top[0]);
    const { kind, finger } = classifyConfusion(expected, typed, layout);
    return {
      tone: "tip",
      text: confusionAdvice({ expected, typed, count: top[1], kind, finger }),
      keys: { expected, typed },
    };
  }

  if (
    previous.length >= 3 &&
    session.acc < avgAcc - 4 &&
    session.wpm > avgWpm
  ) {
    return {
      tone: "tip",
      text: {
        fr: "Tu as accéléré, mais la précision a plongé. Ralentis un peu : la justesse d'abord, la vitesse suivra.",
        en: "You sped up, but accuracy dropped. Slow down a little: accuracy first, speed will follow.",
      },
    };
  }
  if (
    session.ms >= 20_000 &&
    session.first > 0 &&
    session.last < session.first * 0.85
  ) {
    return {
      tone: "tip",
      text: {
        fr: "Tu as ralenti en fin de partie. Relâche les épaules, respire, et garde le même tempo jusqu'au bout.",
        en: "You slowed down at the end. Relax your shoulders, breathe, and keep the same tempo to the end.",
      },
    };
  }
  if (session.pauses >= 3) {
    return {
      tone: "tip",
      text: {
        fr: "Quelques arrêts pendant la frappe : lis le mot suivant pendant que tu tapes celui-ci.",
        en: "A few stops while typing: read the next word while you type this one.",
      },
    };
  }
  if (session.errors >= 4 && session.backspaces < session.errors / 2) {
    return {
      tone: "tip",
      text: {
        fr: "Des fautes sont restées dans le texte : un petit retour arrière dès que tu sens l'erreur.",
        en: "Some mistakes stayed in the text: a quick backspace as soon as you feel the error.",
      },
    };
  }
  if (session.steady < 50 && session.ms >= 15_000) {
    return {
      tone: "tip",
      text: {
        fr: "Ton rythme a fait des montagnes russes. Tape comme une musique : régulier, sans t'arrêter.",
        en: "Your rhythm was a roller coaster. Type like music: steady, without stopping.",
      },
    };
  }
  if (session.acc >= 98) {
    return {
      tone: "bravo",
      text: {
        fr: `${String(session.acc)} % de précision : du travail d'orfèvre ! Tu peux accélérer un peu.`,
        en: `${String(session.acc)}% accuracy: craftsmanship! You can speed up a little.`,
      },
    };
  }
  if (previous.length >= 3 && session.wpm >= avgWpm + 2) {
    return {
      tone: "bravo",
      text: {
        fr: `Plus rapide que ta moyenne (${String(Math.round(avgWpm))} mpm) : continue comme ça !`,
        en: `Faster than your average (${String(Math.round(avgWpm))} wpm): keep it up!`,
      },
    };
  }
  return {
    tone: "tip",
    text: {
      fr: "Garde les yeux sur l'écran, pas sur le clavier : c'est comme ça qu'on devient vraiment rapide.",
      en: "Keep your eyes on the screen, not the keyboard: that's how you get really fast.",
    },
  };
}
