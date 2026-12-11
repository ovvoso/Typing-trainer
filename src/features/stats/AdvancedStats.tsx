import { useMemo, useState } from "react";
import {
  BrainCircuit,
  CalendarDays,
  Crown,
  Download,
  Flame,
  Keyboard,
  Snowflake,
  SpellCheck,
  TrendingUp,
} from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { freezeReady } from "../goals/freeze";
import type { Heatmap } from "../keyboard/heatmap";
import { wordsToReview } from "../review/missedWords";
import { useUserData } from "../sync/userData";
import {
  historyCsv,
  keyTable,
  monthlyStats,
  streakCalendar,
  type CalendarDay,
} from "./advanced";
import type { RunResult } from "./history";
import {
  INTL_LOCALES,
  useLocale,
  useT,
  type Locale,
  type Text,
} from "../../shared/i18n";

interface Props {
  /** Abonné frappe Pro : statistiques avancées et gel de série. */
  pro: boolean;
  history: readonly RunResult[];
  heatmap: Heatmap;
}

/** Touches montrées avant « Voir toutes les touches ». */
const KEYS_SHOWN = 12;
const WEEKDAYS: Readonly<Record<Locale, readonly string[]>> = {
  fr: ["L", "M", "M", "J", "V", "S", "D"],
  en: ["M", "T", "W", "T", "F", "S", "S"],
};
const DAY_OPTIONS: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
};
const DAY_LABELS: Readonly<Record<Locale, Intl.DateTimeFormat>> = {
  fr: new Intl.DateTimeFormat(INTL_LOCALES.fr, DAY_OPTIONS),
  en: new Intl.DateTimeFormat(INTL_LOCALES.en, DAY_OPTIONS),
};
const DAY_STATES: Readonly<Record<CalendarDay, Text>> = {
  met: { fr: "objectif atteint", en: "goal reached" },
  frozen: { fr: "série gelée", en: "streak frozen" },
  missed: { fr: "pas d'objectif", en: "no goal" },
  future: { fr: "à venir", en: "upcoming" },
};

const TEASER: readonly Text[] = [
  {
    fr: "Ta progression mois par mois : temps, XP, vitesse.",
    en: "Your progress month by month: time, XP, speed.",
  },
  {
    fr: "La précision de chaque touche, une par une.",
    en: "The accuracy of every key, one by one.",
  },
  { fr: "Tes mots les plus ratés.", en: "Your most missed words." },
  {
    fr: "L'export de ton historique pour un tableur.",
    en: "Export your history to a spreadsheet.",
  },
  {
    fr: "Le gel de série : un jour manqué par semaine pardonné.",
    en: "Streak freeze: one missed day a week forgiven.",
  },
];

/**
 * Calendrier de la série (pour tous) et statistiques avancées (frappe Pro) :
 * mois par mois, toutes les touches, mots ratés, export.
 */
export function AdvancedStats({ pro, history, heatmap }: Props) {
  const { daily, rewards, words } = useUserData();
  const [now] = useState(Date.now);

  return (
    <>
      <StreakCalendar pro={pro} now={now} daily={daily} />
      {pro ? (
        <>
          <Months daily={daily} rewards={rewards} history={history} now={now} />
          <Keys heatmap={heatmap} />
          <MissedWords words={words} />
          <Export history={history} />
        </>
      ) : (
        <ProStatsTeaser />
      )}
    </>
  );
}

function StreakCalendar({
  pro,
  now,
  daily,
}: {
  pro: boolean;
  now: number;
  daily: ReturnType<typeof useUserData>["daily"];
}) {
  const t = useT();
  const locale = useLocale();
  const weeks = useMemo(() => streakCalendar(daily, now), [daily, now]);
  const ready = freezeReady(daily, now);
  return (
    <Card
      title={t({ fr: "Ta série", en: "Your streak" })}
      icon={
        <CalendarDays size={22} aria-hidden="true" className="text-streak" />
      }
      description={
        pro
          ? ready
            ? t({
                fr: "Gel de série prêt : si tu manques un jour cette semaine, ta série est protégée.",
                en: "Streak freeze ready: if you miss a day this week, your streak is protected.",
              })
            : t({
                fr: "Gel de série utilisé cette semaine : il revient lundi.",
                en: "Streak freeze used this week: it comes back on Monday.",
              })
          : t({
              fr: "Avec frappe Pro, un jour manqué par semaine ne casse pas ta série.",
              en: "With frappe Pro, one missed day a week doesn't break your streak.",
            })
      }
    >
      <table className="w-full max-w-md table-fixed border-separate border-spacing-1.5 self-center">
        <caption className="sr-only">
          {t({
            fr: "Les cinq dernières semaines de ta série",
            en: "The last five weeks of your streak",
          })}
        </caption>
        <thead>
          <tr>
            {WEEKDAYS[locale].map((day, i) => (
              <th
                key={i}
                scope="col"
                className="text-xs font-extrabold text-subtle"
              >
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.monday}>
              {week.days.map(({ key, state }) => (
                <td key={key} className="p-0">
                  <DayCell dayKey={key} state={state} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function DayCell({ dayKey, state }: { dayKey: string; state: CalendarDay }) {
  const locale = useLocale();
  const [y = 0, m = 1, d = 1] = dayKey.split("-").map(Number);
  const date = DAY_LABELS[locale].format(new Date(y, m - 1, d));
  const label = `${date}${locale === "en" ? ":" : " :"} ${DAY_STATES[state][locale]}`;
  const look =
    state === "met"
      ? "bg-streak text-on-bright"
      : state === "frozen"
        ? "bg-info text-on-bright"
        : state === "missed"
          ? "bg-border/60 text-subtle"
          : "border-2 border-dashed border-border";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`flex aspect-square items-center justify-center rounded-xl ${look}`}
    >
      {state === "met" ? (
        <Flame size={18} aria-hidden="true" fill="currentColor" />
      ) : state === "frozen" ? (
        <Snowflake size={18} aria-hidden="true" />
      ) : (
        <span aria-hidden="true" className="text-xs font-bold">
          {d}
        </span>
      )}
    </span>
  );
}

function Months({
  daily,
  rewards,
  history,
  now,
}: {
  daily: ReturnType<typeof useUserData>["daily"];
  rewards: ReturnType<typeof useUserData>["rewards"];
  history: readonly RunResult[];
  now: number;
}) {
  const t = useT();
  const locale = useLocale();
  const months = useMemo(
    () => monthlyStats(daily, rewards, history, now, 6, locale),
    [daily, rewards, history, now, locale],
  );
  const wpm = t({ fr: "mpm", en: "wpm" });
  const most = Math.max(1, ...months.map((m) => m.minutes));
  return (
    <Card
      title={t({ fr: "Mois par mois", en: "Month by month" })}
      icon={<TrendingUp size={22} aria-hidden="true" className="text-info" />}
      description={t({
        fr: "Temps de frappe, XP et vitesse en entraînement libre, sur six mois.",
        en: "Typing time, XP and free practice speed over six months.",
      })}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="text-xs tracking-wide text-subtle uppercase">
            <tr>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                {t({ fr: "Mois", en: "Month" })}
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                {t({ fr: "Temps", en: "Time" })}
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                XP
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                {t({ fr: "Parties", en: "Games" })}
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                {t({ fr: "Vitesse moy.", en: "Avg speed" })}
              </th>
              <th scope="col" className="py-2 font-extrabold">
                {t({ fr: "Record", en: "Best" })}
              </th>
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr key={month.key} className="border-t-2 border-border">
                <th scope="row" className="py-2.5 pr-3 font-bold text-text">
                  {month.label}
                </th>
                <td className="py-2.5 pr-3">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 rounded-full bg-accent"
                      style={{ width: `${(month.minutes / most) * 4}rem` }}
                    />
                    {month.minutes} min
                  </span>
                </td>
                <td className="py-2.5 pr-3">{month.xp}</td>
                <td className="py-2.5 pr-3">{month.plays}</td>
                <td className="py-2.5 pr-3">
                  {month.avgWpm === null
                    ? "–"
                    : `${String(month.avgWpm)} ${wpm}`}
                </td>
                <td className="py-2.5">
                  {month.bestWpm === null
                    ? "–"
                    : `${String(month.bestWpm)} ${wpm}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Keys({ heatmap }: { heatmap: Heatmap }) {
  const t = useT();
  const rows = useMemo(() => keyTable(heatmap), [heatmap]);
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, KEYS_SHOWN);
  return (
    <Card
      title={t({ fr: "Toutes tes touches", en: "All your keys" })}
      icon={<Keyboard size={22} aria-hidden="true" className="text-purple" />}
      description={t({
        fr: "De la moins précise à la plus précise, tous appareils confondus.",
        en: "From least to most accurate, across all your devices.",
      })}
    >
      {rows.length === 0 ? (
        <p className="text-sm text-subtle">
          {t({
            fr: "Joue quelques parties pour remplir ce tableau.",
            en: "Play a few games to fill in this table.",
          })}
        </p>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((row) => (
              <li
                key={row.key}
                className="flex items-center gap-3 rounded-2xl border-2 border-border px-3 py-2"
              >
                <kbd className="flex h-9 min-w-9 items-center justify-center rounded-lg border-2 border-b-4 border-border px-2 font-mono text-base font-bold text-text">
                  {row.key === " " ? t({ fr: "espace", en: "space" }) : row.key}
                </kbd>
                <span className="flex flex-col text-sm leading-tight tabular-nums">
                  <span
                    className={`font-extrabold ${row.accuracy < 90 ? "text-error" : "text-text"}`}
                  >
                    {t({
                      fr: `${String(row.accuracy)} %`,
                      en: `${String(row.accuracy)}%`,
                    })}
                  </span>
                  <span className="text-subtle">
                    {row.errors} / {row.attempts}
                    <span className="sr-only">
                      {t({ fr: " erreurs", en: " errors" })}
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {rows.length > KEYS_SHOWN && (
            <Button
              variant="secondary"
              onClick={() => {
                setAll((v) => !v);
              }}
              aria-expanded={all}
              className="self-start"
            >
              {all
                ? t({ fr: "Moins de touches", en: "Fewer keys" })
                : t({
                    fr: `Voir les ${String(rows.length)} touches`,
                    en: `See all ${String(rows.length)} keys`,
                  })}
            </Button>
          )}
        </>
      )}
    </Card>
  );
}

function MissedWords({
  words,
}: {
  words: ReturnType<typeof useUserData>["words"];
}) {
  const t = useT();
  const list = useMemo(() => wordsToReview(words, 10), [words]);
  return (
    <Card
      title={t({ fr: "Mots les plus ratés", en: "Most missed words" })}
      icon={<SpellCheck size={22} aria-hidden="true" className="text-pink" />}
      description={t({
        fr: "Ceux que la révision ciblée te fera retravailler.",
        en: "The ones targeted review will have you practice again.",
      })}
      aside={
        list.length > 0 && (
          <a
            href={hrefFor("review")}
            className="flex items-center gap-1.5 rounded-xl bg-purple px-3 py-1.5 text-sm font-extrabold text-on-bright hover:brightness-110"
          >
            <BrainCircuit size={18} aria-hidden="true" />
            {t({ fr: "Réviser", en: "Review" })}
          </a>
        )
      }
    >
      {list.length === 0 ? (
        <p className="text-sm text-subtle">
          {t({
            fr: "Aucun mot raté pour l'instant.",
            en: "No missed words yet.",
          })}
        </p>
      ) : (
        <ol className="flex flex-wrap gap-2">
          {list.map((w) => (
            <li
              key={w.word}
              className="flex items-center gap-2 rounded-2xl border-2 border-border px-3 py-1.5 font-mono font-bold text-text"
            >
              {w.word}
              <span className="font-sans text-sm text-subtle tabular-nums">
                ×{w.misses}
                <span className="sr-only">
                  {t({ fr: " erreurs", en: " errors" })}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function Export({ history }: { history: readonly RunResult[] }) {
  const t = useT();
  const locale = useLocale();
  const download = () => {
    // BOM : Excel lit alors les accents correctement.
    const blob = new Blob(["﻿", historyCsv(history, locale)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download =
      locale === "en" ? "frappe-history.csv" : "frappe-historique.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card
      title={t({ fr: "Exporter", en: "Export" })}
      icon={<Download size={22} aria-hidden="true" className="text-success" />}
      description={t({
        fr: "Tes parties d'entraînement libre, à ouvrir dans un tableur.",
        en: "Your free practice games, to open in a spreadsheet.",
      })}
    >
      <Button
        variant="secondary"
        onClick={download}
        disabled={history.length === 0}
        icon={<Download size={20} aria-hidden="true" />}
        className="self-start"
      >
        {t({ fr: "Télécharger (CSV)", en: "Download (CSV)" })}
      </Button>
    </Card>
  );
}

function ProStatsTeaser() {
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
        {t({ fr: "Statistiques avancées", en: "Advanced stats" })}
      </h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 font-semibold text-text">
        {TEASER.map((item) => (
          <li key={item.fr}>{t(item)}</li>
        ))}
      </ul>
      <a
        href={hrefFor("pro")}
        className="press flex min-h-12 items-center justify-center gap-2 self-start rounded-2xl bg-[#ffc21a] px-6 font-extrabold tracking-wide text-[#5c3d00] uppercase [--press:#b98500]"
      >
        <Crown size={20} aria-hidden="true" fill="currentColor" />
        {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
      </a>
    </section>
  );
}
