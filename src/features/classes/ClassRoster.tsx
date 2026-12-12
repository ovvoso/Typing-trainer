import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Flame,
  RefreshCw,
  Trash2,
  UserMinus,
} from "lucide-react";
import { classHref, goBack, hrefFor } from "../../app/routes";
import {
  INTL_LOCALES,
  useLocale,
  useT,
  type Locale,
  type Text,
} from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { Stat } from "../../shared/ui/Stat";
import { Avatar } from "../account/Avatar";
import { loadClient } from "../account/client";
import { downloadFile } from "../certificate/share";
import { MascotSays } from "../mascot/Mascot";
import { levelFor } from "../rewards/rewards";
import {
  ClassesUnavailableError,
  deleteClass,
  explainClassError,
  fetchRoster,
  removeMember,
  resetCode,
} from "./api";
import {
  classSummary,
  formatCode,
  isInactive,
  joinLink,
  membersCsv,
  sortMembers,
  type ClassMember,
  type SchoolClass,
  type SortKey,
} from "./classes";
import { ClassHomework } from "./ClassHomework";

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error"; message: Text }
  | { status: "ready"; schoolClass: SchoolClass; members: ClassMember[] };

const SORTS: readonly { key: SortKey; label: Text }[] = [
  { key: "name", label: { fr: "Nom", en: "Name" } },
  { key: "recentWpm", label: { fr: "Vitesse", en: "Speed" } },
  { key: "accuracy", label: { fr: "Précision", en: "Accuracy" } },
  { key: "lessonsPassed", label: { fr: "Leçons", en: "Lessons" } },
  { key: "weekMinutes", label: { fr: "Temps (7 j)", en: "Time (7 d)" } },
  { key: "xp", label: { fr: "XP", en: "XP" } },
  {
    key: "lastPlayedAt",
    label: { fr: "Dernière partie", en: "Last played" },
  },
];

const DAY = 24 * 60 * 60 * 1000;

/** « aujourd'hui », « hier », « il y a 5 jours », « jamais ». */
function lastPlayed(at: number | null, now: number, locale: Locale): string {
  if (at === null) return locale === "fr" ? "jamais" : "never";
  const days = Math.floor(now / DAY) - Math.floor(at / DAY);
  return new Intl.RelativeTimeFormat(INTL_LOCALES[locale], {
    numeric: "auto",
  }).format(-Math.max(0, days), "day");
}

/** Tableau de suivi d'une classe, pour son formateur. */
export function ClassRoster({ classId }: { classId: string }) {
  const t = useT();
  const locale = useLocale();
  const [view, setView] = useState<View>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const [sort, setSort] = useState<SortKey>("name");
  const [now] = useState(Date.now);
  const refresh = () => {
    setVersion((v) => v + 1);
  };

  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    void (async () => {
      let next: View;
      try {
        const roster = await fetchRoster(await loadClient(), classId);
        next = { status: "ready", ...roster };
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
  }, [classId, version]);

  const back = (
    <Button
      variant="ghost"
      className="self-start !px-2"
      onClick={() => {
        goBack(hrefFor("classes"));
      }}
      icon={<ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />}
    >
      {t({ fr: "Classes", en: "Classes" })}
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

  const { schoolClass, members } = view;
  const summary = classSummary(members, now);
  const sorted = sortMembers(members, sort, locale);

  return (
    <div className="flex flex-col gap-6">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate text-3xl font-black tracking-tight text-text">
            {schoolClass.name}
          </h1>
          <p className="text-base text-subtle">
            {t({
              fr: `Formateur : ${schoolClass.ownerName}`,
              en: `Teacher: ${schoolClass.ownerName}`,
            })}
          </p>
        </div>
        <Button
          variant="ghost"
          onClick={refresh}
          icon={<RefreshCw size={18} aria-hidden="true" />}
        >
          {t({ fr: "Actualiser", en: "Refresh" })}
        </Button>
      </div>

      <InviteCard
        schoolClass={schoolClass}
        onChanged={(next) => {
          setView({ ...view, schoolClass: next });
        }}
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={t({ fr: "élèves", en: "students" })}
          value={summary.students}
        />
        <Stat
          label={t({ fr: "actifs cette semaine", en: "active this week" })}
          value={summary.active}
        />
        <Stat
          label={t({ fr: "vitesse moyenne (mpm)", en: "average speed (wpm)" })}
          value={summary.recentWpm}
        />
        <Stat
          label={t({ fr: "précision moyenne", en: "average accuracy" })}
          value={`${String(summary.accuracy)} %`}
        />
      </section>

      {members.length === 0 ? (
        <MascotSays mood="encourage">
          {t({
            fr: "Pas encore d'élève. Donne-leur le code ou le lien : ils apparaîtront ici dès qu'ils auront rejoint la classe.",
            en: "No students yet. Give them the code or the link: they will show up here as soon as they join.",
          })}
        </MascotSays>
      ) : (
        <section aria-labelledby="roster-title" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="roster-title" className="text-xl font-black text-text">
              {t({ fr: "Élèves", en: "Students" })}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm font-bold text-subtle">
                {t({ fr: "Trier par", en: "Sort by" })}
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as SortKey);
                  }}
                  className="min-h-11 rounded-xl border-2 border-border bg-bg px-3 text-base text-text"
                >
                  {SORTS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {t(s.label)}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="secondary"
                icon={<Download size={18} aria-hidden="true" />}
                onClick={() => {
                  const csv = membersCsv(sorted, locale);
                  // BOM : Excel lit alors les accents correctement.
                  downloadFile(
                    new Blob(["﻿", csv], {
                      type: "text/csv;charset=utf-8",
                    }),
                    `frappe-${schoolClass.name.replace(/[^\p{L}\p{N}]+/gu, "-")}.csv`,
                  );
                }}
              >
                {t({ fr: "Exporter", en: "Export" })}
              </Button>
            </div>
          </div>
          <div className="relative overflow-x-auto rounded-3xl border-2 border-border bg-surface">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="border-b-2 border-border text-xs font-extrabold tracking-wider text-subtle uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    {t({ fr: "Élève", en: "Student" })}
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    {t({ fr: "Vitesse", en: "Speed" })}
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    {t({ fr: "Précision", en: "Accuracy" })}
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    {t({ fr: "Leçons", en: "Lessons" })}
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    {t({ fr: "Temps (7 j)", en: "Time (7 d)" })}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    {t({ fr: "Dernière partie", en: "Last played" })}
                  </th>
                  <th scope="col" className="px-3 py-3">
                    <span className="sr-only">
                      {t({ fr: "Actions", en: "Actions" })}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-border">
                {sorted.map((member) => (
                  <MemberRow
                    key={member.userId}
                    classId={schoolClass.id}
                    member={member}
                    now={now}
                    onRemoved={() => {
                      setView({
                        ...view,
                        members: members.filter(
                          (m) => m.userId !== member.userId,
                        ),
                      });
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-subtle">
            {t({
              fr: "Vitesse et précision : moyenne des 10 dernières parties. Les chiffres arrivent après chaque partie de l'élève, quand il est connecté.",
              en: "Speed and accuracy: average of the last 10 games. Figures arrive after each of the student's games, when signed in.",
            })}
          </p>
        </section>
      )}

      <ClassHomework classId={schoolClass.id} members={members} />

      <DeleteClass schoolClass={schoolClass} />
    </div>
  );
}

function MemberRow({
  classId,
  member,
  now,
  onRemoved,
}: {
  classId: string;
  member: ClassMember;
  now: number;
  onRemoved: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  const inactive = isInactive(member, now);
  const level = levelFor(member.xp).level;

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await removeMember(await loadClient(), classId, member.userId);
      onRemoved();
    } catch (e) {
      setError(explainClassError(e));
      setBusy(false);
    }
  };

  return (
    <tr className="align-middle">
      <th scope="row" className="px-4 py-3 font-normal">
        <span className="flex items-center gap-3">
          <Avatar name={member.name} url={member.avatarUrl} size={40} />
          <span className="flex min-w-0 flex-col">
            <a
              href={classHref(`${classId}/${member.userId}`)}
              className="truncate font-black text-text underline decoration-border decoration-2 underline-offset-4 hover:decoration-accent"
            >
              {member.name}
            </a>
            <span className="flex items-center gap-2 text-xs font-bold text-subtle">
              {t({
                fr: `Niveau ${String(level)}`,
                en: `Level ${String(level)}`,
              })}
              {member.streak > 0 && (
                <span className="flex items-center gap-0.5 text-streak">
                  <Flame size={12} aria-hidden="true" fill="currentColor" />
                  {member.streak}
                </span>
              )}
            </span>
          </span>
        </span>
      </th>
      <td className="px-3 py-3 text-right font-bold text-text tabular-nums">
        {member.recentWpm}{" "}
        <span className="text-xs text-subtle">
          {t({ fr: "mpm", en: "wpm" })}
        </span>
        <span className="block text-xs font-semibold text-subtle">
          {t({
            fr: `record ${String(member.bestWpm)}`,
            en: `best ${String(member.bestWpm)}`,
          })}
        </span>
      </td>
      <td className="px-3 py-3 text-right font-bold text-text tabular-nums">
        {member.accuracy} %
      </td>
      <td className="px-3 py-3 text-right font-bold text-text tabular-nums">
        {member.lessonsPassed}
        <span className="block text-xs font-semibold text-subtle">
          {t({
            fr: `${String(member.stars)} étoiles`,
            en: `${String(member.stars)} stars`,
          })}
        </span>
      </td>
      <td className="px-3 py-3 text-right font-bold text-text tabular-nums">
        {member.weekMinutes} min
      </td>
      <td className="px-3 py-3">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
            inactive ? "bg-error/15 text-error" : "bg-success/15 text-success"
          }`}
        >
          {lastPlayed(member.lastPlayedAt, now, locale)}
        </span>
      </td>
      <td className="px-3 py-3 text-right">
        {confirming ? (
          <span className="flex flex-col items-end gap-1">
            <span className="flex gap-1">
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => void remove()}
              >
                {t({ fr: "Retirer", en: "Remove" })}
              </Button>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setConfirming(false);
                }}
              >
                {t({ fr: "Non", en: "No" })}
              </Button>
            </span>
            {error && (
              <span role="alert" className="text-xs font-semibold text-error">
                {t(error)}
              </span>
            )}
          </span>
        ) : (
          <Button
            variant="ghost"
            className="!px-2"
            aria-label={t({
              fr: `Retirer ${member.name} de la classe`,
              en: `Remove ${member.name} from the class`,
            })}
            title={t({ fr: "Retirer de la classe", en: "Remove from class" })}
            onClick={() => {
              setConfirming(true);
            }}
            icon={<UserMinus size={20} aria-hidden="true" />}
          />
        )}
      </td>
    </tr>
  );
}

/** Code et lien d'invitation, à copier ou à changer. */
function InviteCard({
  schoolClass,
  onChanged,
}: {
  schoolClass: SchoolClass;
  onChanged: (next: SchoolClass) => void;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  const link = joinLink(window.location.origin, schoolClass.code);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      setError({
        fr: "Copie impossible : sélectionne le lien à la main.",
        en: "Could not copy: select the link by hand.",
      });
    }
  };

  const change = async () => {
    setBusy(true);
    setError(null);
    try {
      onChanged(await resetCode(await loadClient(), schoolClass.id));
      setConfirming(false);
    } catch (e) {
      setError(explainClassError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={t({ fr: "Inviter des élèves", en: "Invite students" })}
      description={t({
        fr: "Écris le code au tableau, ou envoie le lien (WhatsApp, e-mail…). Les élèves doivent avoir un compte frappe.",
        en: "Write the code on the board, or send the link (WhatsApp, email…). Students need a frappe account.",
      })}
      className="border-accent"
    >
      <p
        className="text-center font-mono text-4xl font-black tracking-[0.2em] text-text sm:text-5xl"
        aria-label={t({
          fr: `Code de la classe : ${schoolClass.code.split("").join(" ")}`,
          en: `Class code: ${schoolClass.code.split("").join(" ")}`,
        })}
      >
        {formatCode(schoolClass.code)}
      </p>
      <p className="truncate rounded-2xl bg-bg px-4 py-3 text-center font-mono text-sm text-subtle select-all">
        {link}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          block
          onClick={() => void copy()}
          icon={
            copied ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <Copy size={18} aria-hidden="true" />
            )
          }
        >
          {copied
            ? t({ fr: "Lien copié", en: "Link copied" })
            : t({ fr: "Copier le lien", en: "Copy the link" })}
        </Button>
        {!confirming && (
          <Button
            block
            variant="secondary"
            onClick={() => {
              setConfirming(true);
            }}
            icon={<RefreshCw size={18} aria-hidden="true" />}
          >
            {t({ fr: "Nouveau code", en: "New code" })}
          </Button>
        )}
      </div>
      {confirming && (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-border p-3">
          <p className="text-sm font-bold text-text">
            {t({
              fr: "L'ancien code et l'ancien lien ne marcheront plus. Les élèves déjà inscrits restent dans la classe.",
              en: "The old code and link will stop working. Students already in the class stay in it.",
            })}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} onClick={() => void change()}>
              {t({ fr: "Changer le code", en: "Change the code" })}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t({ fr: "Annuler", en: "Cancel" })}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(error)}
        </p>
      )}
      <span role="status" className="sr-only">
        {copied ? t({ fr: "Lien copié", en: "Link copied" }) : ""}
      </span>
    </Card>
  );
}

function DeleteClass({ schoolClass }: { schoolClass: SchoolClass }) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteClass(await loadClient(), schoolClass.id);
      goBack(hrefFor("classes"));
    } catch (e) {
      setError(explainClassError(e));
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-3xl border-2 border-error/40 p-4">
      {confirming ? (
        <>
          <p className="font-bold text-text">
            {t({
              fr: `Supprimer « ${schoolClass.name} » ? La liste des élèves et leurs chiffres disparaissent pour toi. Les élèves gardent leurs progrès.`,
              en: `Delete “${schoolClass.name}”? The student list and their figures disappear for you. Students keep their progress.`,
            })}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => void remove()}
              icon={<Trash2 size={18} aria-hidden="true" />}
            >
              {t({ fr: "Supprimer la classe", en: "Delete the class" })}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t({ fr: "Annuler", en: "Cancel" })}
            </Button>
          </div>
        </>
      ) : (
        <Button
          variant="ghost"
          className="self-start text-error"
          onClick={() => {
            setConfirming(true);
          }}
          icon={<Trash2 size={18} aria-hidden="true" />}
        >
          {t({ fr: "Supprimer la classe", en: "Delete the class" })}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(error)}
        </p>
      )}
    </section>
  );
}
