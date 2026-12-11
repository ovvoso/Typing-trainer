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

interface Props {
  /** Abonné frappe Pro : statistiques avancées et gel de série. */
  pro: boolean;
  history: readonly RunResult[];
  heatmap: Heatmap;
}

/** Touches montrées avant « Voir toutes les touches ». */
const KEYS_SHOWN = 12;
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const DAY_LABEL = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const DAY_STATES: Readonly<Record<CalendarDay, string>> = {
  met: "objectif atteint",
  frozen: "série gelée",
  missed: "pas d'objectif",
  future: "à venir",
};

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
  const weeks = useMemo(() => streakCalendar(daily, now), [daily, now]);
  const ready = freezeReady(daily, now);
  return (
    <Card
      title="Ta série"
      icon={
        <CalendarDays size={22} aria-hidden="true" className="text-streak" />
      }
      description={
        pro
          ? ready
            ? "Gel de série prêt : si tu manques un jour cette semaine, ta série est protégée."
            : "Gel de série utilisé cette semaine : il revient lundi."
          : "Avec frappe Pro, un jour manqué par semaine ne casse pas ta série."
      }
    >
      <table className="w-full max-w-md table-fixed border-separate border-spacing-1.5 self-center">
        <caption className="sr-only">
          Les cinq dernières semaines de ta série
        </caption>
        <thead>
          <tr>
            {WEEKDAYS.map((day, i) => (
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
  const [y = 0, m = 1, d = 1] = dayKey.split("-").map(Number);
  const label = `${DAY_LABEL.format(new Date(y, m - 1, d))} : ${DAY_STATES[state]}`;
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
  const months = useMemo(
    () => monthlyStats(daily, rewards, history, now),
    [daily, rewards, history, now],
  );
  const most = Math.max(1, ...months.map((m) => m.minutes));
  return (
    <Card
      title="Mois par mois"
      icon={<TrendingUp size={22} aria-hidden="true" className="text-info" />}
      description="Temps de frappe, XP et vitesse en entraînement libre, sur six mois."
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="text-xs tracking-wide text-subtle uppercase">
            <tr>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                Mois
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                Temps
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                XP
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                Parties
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">
                Vitesse moy.
              </th>
              <th scope="col" className="py-2 font-extrabold">
                Record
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
                  {month.avgWpm === null ? "–" : `${month.avgWpm} mpm`}
                </td>
                <td className="py-2.5">
                  {month.bestWpm === null ? "–" : `${month.bestWpm} mpm`}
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
  const rows = useMemo(() => keyTable(heatmap), [heatmap]);
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, KEYS_SHOWN);
  return (
    <Card
      title="Toutes tes touches"
      icon={<Keyboard size={22} aria-hidden="true" className="text-purple" />}
      description="De la moins précise à la plus précise, tous appareils confondus."
    >
      {rows.length === 0 ? (
        <p className="text-sm text-subtle">
          Joue quelques parties pour remplir ce tableau.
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
                  {row.key === " " ? "espace" : row.key}
                </kbd>
                <span className="flex flex-col text-sm leading-tight tabular-nums">
                  <span
                    className={`font-extrabold ${row.accuracy < 90 ? "text-error" : "text-text"}`}
                  >
                    {row.accuracy} %
                  </span>
                  <span className="text-subtle">
                    {row.errors} / {row.attempts}
                    <span className="sr-only"> erreurs</span>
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
                ? "Moins de touches"
                : `Voir les ${String(rows.length)} touches`}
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
  const list = useMemo(() => wordsToReview(words, 10), [words]);
  return (
    <Card
      title="Mots les plus ratés"
      icon={<SpellCheck size={22} aria-hidden="true" className="text-pink" />}
      description="Ceux que la révision ciblée te fera retravailler."
      aside={
        list.length > 0 && (
          <a
            href={hrefFor("review")}
            className="flex items-center gap-1.5 rounded-xl bg-purple px-3 py-1.5 text-sm font-extrabold text-on-bright hover:brightness-110"
          >
            <BrainCircuit size={18} aria-hidden="true" />
            Réviser
          </a>
        )
      }
    >
      {list.length === 0 ? (
        <p className="text-sm text-subtle">Aucun mot raté pour l'instant.</p>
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
                <span className="sr-only"> erreurs</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function Export({ history }: { history: readonly RunResult[] }) {
  const download = () => {
    // BOM : Excel lit alors les accents correctement.
    const blob = new Blob(["﻿", historyCsv(history)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "frappe-historique.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card
      title="Exporter"
      icon={<Download size={22} aria-hidden="true" className="text-success" />}
      description="Tes parties d'entraînement libre, à ouvrir dans un tableur."
    >
      <Button
        variant="secondary"
        onClick={download}
        disabled={history.length === 0}
        icon={<Download size={20} aria-hidden="true" />}
        className="self-start"
      >
        Télécharger (CSV)
      </Button>
    </Card>
  );
}

function ProStatsTeaser() {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-[#e0a800] bg-[#ffc21a]/15 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-text">
        <Crown
          size={22}
          aria-hidden="true"
          fill="currentColor"
          className="text-[#b98500]"
        />
        Statistiques avancées
      </h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 font-semibold text-text">
        <li>Ta progression mois par mois : temps, XP, vitesse.</li>
        <li>La précision de chaque touche, une par une.</li>
        <li>Tes mots les plus ratés.</li>
        <li>L'export de ton historique pour un tableur.</li>
        <li>Le gel de série : un jour manqué par semaine pardonné.</li>
      </ul>
      <a
        href={hrefFor("pro")}
        className="press flex min-h-12 items-center justify-center gap-2 self-start rounded-2xl bg-[#ffc21a] px-6 font-extrabold tracking-wide text-[#5c3d00] uppercase [--press:#b98500]"
      >
        <Crown size={20} aria-hidden="true" fill="currentColor" />
        Découvrir frappe Pro
      </a>
    </section>
  );
}
