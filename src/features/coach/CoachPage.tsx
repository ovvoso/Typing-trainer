import { useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  BookOpenCheck,
  Brain,
  CaseUpper,
  Crosshair,
  Crown,
  Eraser,
  Flame,
  Gauge,
  Hand,
  Hash,
  Hourglass,
  Lock,
  Play,
  Shuffle,
  Snail,
  SpellCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { hrefFor, navigate } from "../../app/routes";
import { Card } from "../../shared/ui/Card";
import { Button } from "../../shared/ui/Button";
import { FINGER_COLORS } from "../keyboard/fingerColors";
import { heatmapTotals } from "../keyboard/heatmap";
import { FINGER_LABELS } from "../keyboard/layout";
import { useLayout } from "../keyboard/LayoutContext";
import { Mascot } from "../mascot/Mascot";
import { useUserData } from "../sync/userData";
import {
  buildReport,
  MIN_SESSIONS,
  type Aspect,
  type AspectId,
  type CoachReport,
  type Confusion,
  type Level,
} from "./analysis";
import { coachTotals } from "./journal";
import { useTypewriter } from "./useTypewriter";
import { useLocale, useT, type Locale, type Text } from "../../shared/i18n";

interface Props {
  /** Abonné frappe Pro : bilan complet et séance du jour. */
  pro: boolean;
}

const ICONS: Readonly<Record<AspectId, LucideIcon>> = {
  accuracy: Crosshair,
  speed: Gauge,
  rhythm: Activity,
  endurance: Hourglass,
  fingers: Hand,
  confusions: Shuffle,
  slowKeys: Snail,
  capitals: CaseUpper,
  accents: SpellCheck,
  symbols: Hash,
  corrections: Eraser,
  focus: Brain,
  habit: Flame,
  progress: TrendingUp,
};

const LEVELS: Readonly<
  Record<Level, { label: Text; bar: string; chip: string }>
> = {
  top: {
    label: { fr: "Point fort", en: "Strength" },
    bar: "bg-success",
    chip: "bg-success/15 text-text",
  },
  good: {
    label: { fr: "Correct", en: "Fine" },
    bar: "bg-info",
    chip: "bg-info/15 text-info-ink",
  },
  work: {
    label: { fr: "À travailler", en: "To work on" },
    bar: "bg-streak",
    chip: "bg-streak/15 text-text",
  },
};

const COACH_TEASER: readonly Text[] = [
  {
    fr: "Ton bilan sur 14 aspects, avec un conseil pour chacun.",
    en: "Your report on 14 aspects, with a tip for each.",
  },
  {
    fr: "Tes confusions de touches expliquées (doigt, main, voisine).",
    en: "Your key mix-ups explained (finger, hand, neighbor).",
  },
  {
    fr: "La précision et la vitesse de chacun de tes doigts.",
    en: "The accuracy and speed of each of your fingers.",
  },
  {
    fr: "La séance du jour : des manches préparées pour toi, avec des étoiles.",
    en: "Today's session: rounds prepared for you, with stars.",
  },
];

/** Aspects montrés sans frappe Pro : le plus faible et le plus fort. */
const FREE_ASPECTS = 2;

const keyLabel = (key: string, locale: Locale) =>
  key === " " ? (locale === "en" ? "space" : "espace") : key;

/** Coach Clac : bilan de frappe sur de nombreux aspects, et séance du jour. */
export function CoachPage({ pro }: Props) {
  const data = useUserData();
  const layout = useLayout();
  const [now] = useState(Date.now);
  const report = useMemo(
    () =>
      buildReport({
        totals: coachTotals(data.coach),
        heatmap: heatmapTotals(data.heatmap),
        daily: data.daily,
        layout,
        now,
      }),
    [data.coach, data.heatmap, data.daily, layout, now],
  );

  return (
    <div className="flex flex-col gap-8">
      <CoachHero report={report} />
      {report.ready ? (
        <>
          <DailySessionCard pro={pro} />
          <Aspects aspects={report.aspects} pro={pro} />
          {pro ? (
            <>
              <Confusions confusions={report.confusions} />
              <Fingers report={report} />
            </>
          ) : (
            <ProCoachTeaser />
          )}
        </>
      ) : (
        <NotReady missing={report.missing} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// En-tête : Clac, sa phrase et la forme du jour
// ---------------------------------------------------------------------------

function CoachHero({ report }: { report: CoachReport }) {
  const t = useT();
  const headline = t(report.headline);
  const { visible, done } = useTypewriter(headline, 500);
  const mood = !report.ready
    ? "wave"
    : report.form >= 80
      ? "cheer"
      : report.form >= 55
        ? "happy"
        : "encourage";
  return (
    <section className="flex flex-col items-center gap-6 rounded-3xl border-2 border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
      <div className="animate-slide-up">
        <Mascot mood={mood} coach size={132} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-center sm:text-left">
        <h1 className="text-3xl font-black tracking-tight text-text">
          Coach Clac
        </h1>
        <p className="min-h-14 text-lg font-bold text-text">
          <span className="sr-only">{headline}</span>
          <span aria-hidden="true">
            {visible}
            {!done && (
              <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-accent align-middle" />
            )}
          </span>
        </p>
      </div>
      {report.ready && <FormRing value={report.form} />}
    </section>
  );
}

/** Anneau de la forme du jour, qui se remplit à l'affichage. */
function FormRing({ value }: { value: number }) {
  const t = useT();
  const radius = 44;
  const length = 2 * Math.PI * radius;
  const color =
    value >= 80
      ? "var(--color-success)"
      : value >= 55
        ? "var(--color-info)"
        : "var(--color-streak)";
  return (
    <div
      role="img"
      aria-label={t({
        fr: `Forme du jour : ${String(value)} sur 100`,
        en: `Today's form: ${String(value)} out of 100`,
      })}
      className="relative size-32 shrink-0 animate-pop"
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-border"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - value / 100)}
          className="coach-ring"
          style={{ ["--ring-length" as string]: String(length) }}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center"
      >
        <span className="text-3xl font-black text-text">{value}</span>
        <span className="text-xs font-extrabold text-subtle uppercase">
          {t({ fr: "forme", en: "form" })}
        </span>
      </span>
    </div>
  );
}

function NotReady({ missing }: { missing: number }) {
  const t = useT();
  const done = MIN_SESSIONS - missing;
  return (
    <Card
      title={t({
        fr: "Ton premier bilan arrive",
        en: "Your first report is coming",
      })}
      icon={
        <BookOpenCheck size={22} aria-hidden="true" className="text-info" />
      }
      description={t({
        fr: `Joue encore ${String(missing)} partie${missing > 1 ? "s" : ""} : Clac observe ta précision, ton rythme, tes doigts et tes confusions pour te préparer un vrai bilan.`,
        en: `Play ${String(missing)} more game${missing > 1 ? "s" : ""}: Clac watches your accuracy, rhythm, fingers and mix-ups to prepare a real report.`,
      })}
    >
      <ol
        className="flex gap-3"
        aria-label={t({ fr: "Parties observées", en: "Games observed" })}
      >
        {Array.from({ length: MIN_SESSIONS }, (_, i) => (
          <li
            key={i}
            className={`flex size-12 animate-pop items-center justify-center rounded-full border-2 text-lg font-black ${
              i < done
                ? "border-success bg-success text-on-bright"
                : "border-border bg-bg text-subtle"
            }`}
            style={{ animationDelay: `${String(i * 120)}ms` }}
          >
            {i + 1}
            <span className="sr-only">
              {i < done
                ? t({ fr: " : jouée", en: ": played" })
                : t({ fr: " : à jouer", en: ": to play" })}
            </span>
          </li>
        ))}
      </ol>
      <Button
        className="self-start"
        icon={<Play size={20} aria-hidden="true" />}
        onClick={() => {
          navigate(hrefFor("lessons"));
        }}
      >
        {t({ fr: "Jouer une leçon", en: "Play a lesson" })}
      </Button>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Séance du jour
// ---------------------------------------------------------------------------

function DailySessionCard({ pro }: { pro: boolean }) {
  const t = useT();
  return (
    <section className="relative flex flex-col items-start gap-4 overflow-hidden rounded-3xl bg-accent p-6 text-on-accent sm:flex-row sm:items-center">
      <div className="flex flex-1 flex-col gap-1">
        <h2 className="flex items-center gap-2 text-xl font-black">
          {!pro && <Crown size={22} aria-hidden="true" fill="currentColor" />}
          {t({ fr: "Séance du jour", en: "Today's session" })}
        </h2>
        <p className="font-bold">
          {t({
            fr: "Des manches préparées par Clac rien que pour toi : échauffement, duel de touches, mots piégés et sprint final. Une étoile par défi réussi !",
            en: "Rounds prepared by Clac just for you: warm-up, key duel, tricky words and final sprint. One star per challenge won!",
          })}
        </p>
      </div>
      {pro ? (
        <a
          href={hrefFor("coachSession")}
          className="press inline-flex min-h-13 items-center gap-2 rounded-2xl bg-bg px-6 font-extrabold tracking-wide text-text uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          <Play size={20} aria-hidden="true" />
          {t({ fr: "C'est parti", en: "Let's go" })}
        </a>
      ) : (
        <a
          href={hrefFor("pro")}
          className="press inline-flex min-h-13 items-center gap-2 rounded-2xl bg-bg px-6 font-extrabold tracking-wide text-text uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          <Lock size={20} aria-hidden="true" />
          {t({ fr: "Avec frappe Pro", en: "With frappe Pro" })}
        </a>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Aspects
// ---------------------------------------------------------------------------

function Aspects({ aspects, pro }: { aspects: Aspect[]; pro: boolean }) {
  const t = useT();
  const weakest = aspects[0];
  const strongest = aspects[aspects.length - 1];
  const shown = pro
    ? aspects
    : [weakest, strongest]
        .filter((a): a is Aspect => a !== undefined)
        .filter((a, i, list) => list.indexOf(a) === i)
        .slice(0, FREE_ASPECTS);
  const hidden = aspects.length - shown.length;
  return (
    <section className="flex flex-col gap-4" aria-labelledby="coach-aspects">
      <h2 id="coach-aspects" className="text-xl font-black text-text">
        {pro
          ? t({
              fr: `${String(aspects.length)} aspects de ta frappe`,
              en: `${String(aspects.length)} aspects of your typing`,
            })
          : t({ fr: "Ton bilan express", en: "Your quick report" })}
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {shown.map((a, i) => (
          <AspectCard key={a.id} aspect={a} index={i} />
        ))}
        {!pro && hidden > 0 && (
          <li className="flex flex-col items-start justify-center gap-3 rounded-3xl border-2 border-dashed border-[#e0a800] bg-[#ffc21a]/10 p-5">
            <span className="flex items-center gap-2 font-black text-text">
              <Lock size={20} aria-hidden="true" />
              {t({
                fr: `${String(hidden)} autres aspects analysés`,
                en: `${String(hidden)} more aspects analyzed`,
              })}
            </span>
            <span className="text-sm font-semibold text-subtle">
              {t({
                fr: "Rythme, endurance, doigts, confusions, accents, majuscules, concentration… Débloque le bilan complet avec frappe Pro.",
                en: "Rhythm, endurance, fingers, mix-ups, accents, capitals, focus… Unlock the full report with frappe Pro.",
              })}
            </span>
            <a
              href={hrefFor("pro")}
              className="text-sm font-extrabold text-accent-ink hover:underline"
            >
              {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
            </a>
          </li>
        )}
      </ul>
    </section>
  );
}

function AspectCard({ aspect, index }: { aspect: Aspect; index: number }) {
  const t = useT();
  const Icon = ICONS[aspect.id];
  const level = LEVELS[aspect.level];
  const delay = `${String(150 + index * 90)}ms`;
  return (
    <li
      className="flex animate-slide-up flex-col gap-3 rounded-3xl border-2 border-border bg-surface p-5"
      style={{ animationDelay: delay }}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-bg text-text">
          <Icon size={24} aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <h3 className="font-black text-text">{t(aspect.title)}</h3>
          <span className="truncate text-sm font-bold text-subtle">
            {t(aspect.value)}
          </span>
        </span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-extrabold ${level.chip}`}
        >
          {t(level.label)}
        </span>
      </div>
      <div
        role="meter"
        aria-label={t({
          fr: `${aspect.title.fr} : ${String(aspect.score)} sur 100`,
          en: `${aspect.title.en}: ${String(aspect.score)} out of 100`,
        })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={aspect.score}
        className="h-3 overflow-hidden rounded-full bg-border"
      >
        <div
          className={`h-full origin-left animate-fill rounded-full ${level.bar}`}
          style={{
            width: `${String(Math.max(4, aspect.score))}%`,
            animationDelay: delay,
          }}
        />
      </div>
      <p className="text-sm font-semibold text-text">{t(aspect.advice)}</p>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Confusions, doigts et touches lentes (frappe Pro)
// ---------------------------------------------------------------------------

function Keycap({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "good" | "bad" | "plain";
}) {
  const style =
    tone === "good"
      ? "animate-glow border-success bg-success/15 text-text"
      : tone === "bad"
        ? "animate-shake border-error bg-error-extra text-error"
        : "border-border bg-bg text-text";
  return (
    <kbd
      className={`flex h-12 min-w-12 items-center justify-center rounded-xl border-2 border-b-4 px-2 font-mono text-xl font-black ${style}`}
    >
      {children}
    </kbd>
  );
}

function Confusions({ confusions }: { confusions: Confusion[] }) {
  const t = useT();
  const locale = useLocale();
  return (
    <Card
      title={t({ fr: "Tes confusions", en: "Your mix-ups" })}
      icon={<Shuffle size={22} aria-hidden="true" className="text-pink" />}
      description={t({
        fr: "Les touches que tes doigts mélangent, et comment les démêler.",
        en: "The keys your fingers mix up, and how to sort them out.",
      })}
    >
      {confusions.length === 0 ? (
        <p className="font-semibold text-text">
          {t({
            fr: "Aucune confusion qui revient : tes doigts savent où aller. Bravo !",
            en: "No recurring mix-up: your fingers know where to go. Well done!",
          })}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {confusions.map((c, i) => (
            <li
              key={c.expected + c.typed}
              className="flex animate-slide-up flex-col gap-3 rounded-2xl border-2 border-border bg-bg p-4 sm:flex-row sm:items-center"
              style={{ animationDelay: `${String(i * 100)}ms` }}
            >
              <span className="flex shrink-0 items-center gap-2">
                <Keycap tone="good">
                  <span className="sr-only">
                    {t({ fr: "Attendue : ", en: "Expected: " })}
                  </span>
                  {keyLabel(c.expected, locale)}
                </Keycap>
                <span aria-hidden="true" className="font-black text-subtle">
                  ≠
                </span>
                <Keycap tone="bad">
                  <span className="sr-only">
                    {t({ fr: "tapée : ", en: "typed: " })}
                  </span>
                  {keyLabel(c.typed, locale)}
                </Keycap>
                <span className="ml-1 rounded-full bg-surface px-2 py-0.5 text-xs font-extrabold text-subtle">
                  ×{c.count}
                </span>
              </span>
              <span className="text-sm font-semibold text-text">
                {t(c.advice)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Fingers({ report }: { report: CoachReport }) {
  const t = useT();
  const locale = useLocale();
  const { fingers, slowKeys } = report;
  if (fingers.length === 0 && slowKeys.length === 0) return null;
  const worst = Math.max(0.01, ...fingers.map((f) => f.errorRate));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {fingers.length > 0 && (
        <Card
          title={t({ fr: "Tes doigts", en: "Your fingers" })}
          icon={<Hand size={22} aria-hidden="true" className="text-info" />}
          description={t({
            fr: "Taux d'erreur de chaque doigt, du moins précis au plus précis.",
            en: "Error rate of each finger, from least to most accurate.",
          })}
        >
          <ul className="flex flex-col gap-2">
            {fingers.map((f, i) => (
              <li key={f.finger} className="flex items-center gap-3">
                <span className="w-32 shrink-0 text-sm font-bold text-text first-letter:uppercase">
                  {t(FINGER_LABELS[f.finger])}
                </span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-border">
                  <span
                    className="block h-full origin-left animate-fill rounded-full"
                    style={{
                      width: `${String(Math.max(4, (f.errorRate / worst) * 100))}%`,
                      backgroundColor: FINGER_COLORS[f.finger],
                      animationDelay: `${String(i * 80)}ms`,
                    }}
                  />
                </span>
                <span className="w-32 shrink-0 text-right text-sm font-bold whitespace-nowrap text-subtle">
                  {locale === "en"
                    ? `${(f.errorRate * 100).toFixed(1)}%`
                    : `${(f.errorRate * 100).toFixed(1).replace(".", ",")} %`}
                  {f.ms !== null && ` · ${String(f.ms)} ms`}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {slowKeys.length > 0 && (
        <Card
          title={t({
            fr: "Touches qui te font hésiter",
            en: "Keys that make you hesitate",
          })}
          icon={<Snail size={22} aria-hidden="true" className="text-streak" />}
          description={t({
            fr: "Temps moyen avant de taper la bonne touche.",
            en: "Average time before typing the right key.",
          })}
        >
          <ul className="flex flex-wrap gap-4">
            {slowKeys.map((k, i) => (
              <li
                key={k.key}
                className="flex animate-pop flex-col items-center gap-1"
                style={{ animationDelay: `${String(i * 100)}ms` }}
              >
                <Keycap tone="plain">{keyLabel(k.key, locale)}</Keycap>
                <span className="text-xs font-extrabold text-subtle">
                  {k.ms} ms
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function ProCoachTeaser() {
  const t = useT();
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-[#e0a800] bg-[#ffc21a]/15 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-text">
        <Crown
          size={22}
          aria-hidden="true"
          fill="currentColor"
          className="text-[#b98500]"
        />
        {t({
          fr: "Le coach complet avec frappe Pro",
          en: "The full coach with frappe Pro",
        })}
      </h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 font-semibold text-text">
        {COACH_TEASER.map((item) => (
          <li key={item.fr}>{t(item)}</li>
        ))}
      </ul>
      <a
        href={hrefFor("pro")}
        className="press inline-flex min-h-11 items-center gap-2 self-start rounded-2xl bg-accent px-4 text-sm font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
      >
        <Crown size={18} aria-hidden="true" />
        {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
      </a>
    </section>
  );
}
