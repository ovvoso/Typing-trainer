import { useEffect, useState } from "react";
import { ArrowLeft, Flame, RefreshCw } from "lucide-react";
import { classHref, goBack } from "../../app/routes";
import { INTL_LOCALES, useT, type Locale, type Text } from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { Stat } from "../../shared/ui/Stat";
import { Avatar } from "../account/Avatar";
import { loadClient } from "../account/client";
import { MascotSays } from "../mascot/Mascot";
import { levelFor } from "../rewards/rewards";
import {
  ClassesUnavailableError,
  explainClassError,
  fetchStudent,
} from "./api";
import {
  isInactive,
  lastDays,
  type ClassMember,
  type DayProgress,
  type SchoolClass,
} from "./classes";
import { DayChart } from "./DayChart";
import { StudentHomework } from "./StudentHomework";

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error"; message: Text }
  | {
      status: "ready";
      schoolClass: SchoolClass;
      member: ClassMember;
      progress: DayProgress[] | null;
    };

/** Jours montrés dans les courbes. */
const DAYS = 30;

function joinedOn(at: number, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(at);
}

/** Fiche d'un élève, pour son formateur : chiffres, courbes, touches. */
export function StudentPage({
  classId,
  userId,
}: {
  classId: string;
  userId: string;
}) {
  const t = useT();
  const [view, setView] = useState<View>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [now] = useState(Date.now);

  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    void (async () => {
      let next: View;
      try {
        const found = await fetchStudent(await loadClient(), classId, userId);
        next = { status: "ready", ...found };
      } catch (error) {
        next =
          error instanceof ClassesUnavailableError
            ? { status: "unavailable" }
            : { status: "error", message: explainClassError(error) };
      }
      if (isAlive()) setView(next);
    })();
    return () => {
      alive = false;
    };
  }, [classId, userId, version]);

  const back = (
    <Button
      variant="ghost"
      className="self-start !px-2"
      onClick={() => {
        goBack(classHref(classId));
      }}
      icon={<ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />}
    >
      {view.status === "ready"
        ? view.schoolClass.name
        : t({ fr: "Classe", en: "Class" })}
    </Button>
  );

  if (view.status !== "ready") {
    return (
      <div className="flex flex-col gap-6">
        {back}
        {view.status === "loading" && (
          <p className="text-base font-bold text-subtle">
            {t({ fr: "Chargement…", en: "Loading…" })}
          </p>
        )}
        {view.status === "unavailable" && (
          <MascotSays mood="think">
            {t({
              fr: "Le Plan Classe n'est pas encore activé sur le serveur.",
              en: "Classes are not enabled on the server yet.",
            })}
          </MascotSays>
        )}
        {view.status === "error" && (
          <p role="alert" className="text-base font-semibold text-error">
            {t(view.message)}
          </p>
        )}
      </div>
    );
  }

  const { member, progress } = view;
  const level = levelFor(member.xp).level;
  const days = lastDays(progress ?? [], DAYS, now);
  const played = days.some((d) => d.value !== null);
  const wpm = (v: number) =>
    `${String(Math.round(v))} ${t({ fr: "mpm", en: "wpm" })}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        {back}
        <Button
          variant="ghost"
          onClick={() => {
            setVersion((v) => v + 1);
          }}
          icon={<RefreshCw size={18} aria-hidden="true" />}
          className="shrink-0"
        >
          <span className="sr-only sm:not-sr-only">
            {t({ fr: "Actualiser", en: "Refresh" })}
          </span>
        </Button>
      </div>

      <header className="flex flex-wrap items-center gap-4">
        <Avatar name={member.name} url={member.avatarUrl} size={64} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-3xl font-black tracking-tight text-text">
            {member.name}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-subtle">
            <span>
              {t({
                fr: `Niveau ${String(level)}`,
                en: `Level ${String(level)}`,
              })}
            </span>
            {member.streak > 0 && (
              <span className="flex items-center gap-1 text-streak">
                <Flame size={14} aria-hidden="true" fill="currentColor" />
                {t({
                  fr: `${String(member.streak)} j de série`,
                  en: `${String(member.streak)}-day streak`,
                })}
              </span>
            )}
            <span>
              {t({
                fr: `Dans la classe depuis le ${joinedOn(member.joinedAt, "fr")}`,
                en: `In the class since ${joinedOn(member.joinedAt, "en")}`,
              })}
            </span>
            {isInactive(member, now) && (
              <span className="rounded-full bg-error/15 px-2.5 py-0.5 text-xs font-extrabold text-error">
                {t({
                  fr: "Inactif depuis 7 jours ou plus",
                  en: "Inactive for 7 days or more",
                })}
              </span>
            )}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat
          label={t({
            fr: "vitesse récente (mpm)",
            en: "recent speed (wpm)",
          })}
          value={member.recentWpm}
          highlight
        />
        <Stat
          label={t({ fr: "record (mpm)", en: "best (wpm)" })}
          value={member.bestWpm}
        />
        <Stat
          label={t({ fr: "précision récente", en: "recent accuracy" })}
          value={`${String(member.accuracy)} %`}
        />
        <Stat
          label={t({ fr: "leçons validées", en: "lessons passed" })}
          value={member.lessonsPassed}
        />
        <Stat label={t({ fr: "étoiles", en: "stars" })} value={member.stars} />
        <Stat
          label={t({ fr: "minutes cette semaine", en: "minutes this week" })}
          value={member.weekMinutes}
        />
      </section>

      <StudentHomework classId={view.schoolClass.id} userId={member.userId} />

      <Card title={t({ fr: "Touches à travailler", en: "Keys to work on" })}>
        {member.weakKeys.length > 0 ? (
          <>
            <ul className="flex flex-wrap gap-2">
              {member.weakKeys.map((key) => (
                <li
                  key={key}
                  className="flex h-12 min-w-12 items-center justify-center rounded-xl border-2 border-b-4 border-border bg-bg px-3 font-mono text-xl font-black text-text"
                >
                  {key}
                </li>
              ))}
            </ul>
            <p className="text-sm text-subtle">
              {t({
                fr: "Les touches où l'élève se trompe le plus, de la plus ratée à la moins ratée. Sa révision ciblée les travaille déjà.",
                en: "The keys the student misses most, from worst to least. Their smart review already practices them.",
              })}
            </p>
          </>
        ) : (
          <p className="text-sm text-subtle">
            {t({
              fr: "Pas encore assez de parties pour repérer des touches difficiles.",
              en: "Not enough games yet to spot difficult keys.",
            })}
          </p>
        )}
      </Card>

      <Card
        title={t({
          fr: `Les ${String(DAYS)} derniers jours`,
          en: `The last ${String(DAYS)} days`,
        })}
      >
        {progress === null ? (
          <p className="text-sm text-subtle">
            {t({
              fr: "L'historique jour par jour n'est pas encore activé sur le serveur.",
              en: "Day-by-day history is not enabled on the server yet.",
            })}
          </p>
        ) : !played ? (
          <MascotSays mood="think">
            {t({
              fr: "Les courbes apparaîtront après les prochaines parties de l'élève.",
              en: "Charts will appear after the student's next games.",
            })}
          </MascotSays>
        ) : (
          <div className="flex flex-col gap-8">
            <DayChart
              title={{
                fr: "Vitesse (moyenne des 10 dernières parties)",
                en: "Speed (average of the last 10 games)",
              }}
              kind="line"
              days={days.map((d) => ({
                day: d.day,
                value: d.value?.recentWpm ?? null,
              }))}
              format={wpm}
            />
            <DayChart
              title={{ fr: "Précision", en: "Accuracy" }}
              kind="line"
              floor={80}
              ceiling={100}
              days={days.map((d) => ({
                day: d.day,
                value: d.value?.accuracy ?? null,
              }))}
              format={(v) => `${String(Math.round(v))} %`}
            />
            <DayChart
              title={{
                fr: "Temps de frappe par jour",
                en: "Typing time per day",
              }}
              kind="bar"
              days={days.map((d) => ({
                day: d.day,
                value: d.value?.minutes ?? null,
              }))}
              format={(v) => `${String(Math.round(v))} min`}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
