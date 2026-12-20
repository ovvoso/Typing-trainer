import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronsDown, ChevronsUp } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { createPreference } from "../../shared/storage";
import { Button } from "../../shared/ui/Button";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Avatar } from "../account/Avatar";
import { loadClient } from "../account/client";
import type { AccountState } from "../account/useAccount";
import { MascotSays } from "../mascot/Mascot";
import type { RewardsState } from "../rewards/rewards";
import { fetchGroup, LeaguesUnavailableError, syncLeague } from "./api";
import {
  DEMOTE,
  DIVISIONS,
  divisionOf,
  outcomeOf,
  PROMOTE,
  rankMembers,
  timeLeft,
  TOP_DIVISION,
  weekXp,
  zoneOf,
  type Division,
  type LeagueMember,
} from "./leagues";
import { LeagueShield } from "./LeagueShield";
import { TrophyCase } from "./TrophyCase";
import { useLocale, useT, type Locale } from "../../shared/i18n";

/** Classement relu toutes les minutes tant que la page est ouverte. */
const REFRESH_MS = 60_000;

/** Semaine dont le résultat a déjà été annoncé. */
const announcedPreference = createPreference(
  "league-announced",
  "",
  (value): value is string => /^\d{4}-\d{2}-\d{2}$/.test(value),
);

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; me: LeagueMember; members: LeagueMember[] };

interface Props {
  account: AccountState;
  rewards: RewardsState;
  now: number;
}

/** Onglet Ligues : le classement de la semaine dans son groupe. */
export function LeaguesPage({ account, rewards, now }: Props) {
  const t = useT();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t({ fr: "Ligues", en: "Leagues" })}
        description={t({
          fr: "Gagne de l'XP cette semaine pour monter dans le classement.",
          en: "Earn XP this week to climb the leaderboard.",
        })}
      />
      {account.status === "signedIn" ? (
        <League
          name={account.name}
          avatarUrl={account.avatarUrl}
          userId={account.userId}
          xp={weekXp(rewards, now)}
          now={now}
        />
      ) : (
        <JoinPrompt disabled={account.status === "disabled"} />
      )}
    </div>
  );
}

function JoinPrompt({ disabled }: { disabled: boolean }) {
  const t = useT();
  return (
    <section className="flex flex-col items-center gap-6 rounded-3xl border-2 border-border bg-surface p-8 text-center">
      <div className="flex items-end gap-2">
        {DIVISIONS.slice(0, 4).map((division, i) => (
          <LeagueShield key={division.color} division={i} size={40 + i * 8} />
        ))}
      </div>
      <MascotSays mood="wave">
        {disabled
          ? t({
              fr: "Les ligues arrivent bientôt dans cette version de frappe.",
              en: "Leagues are coming soon to this version of frappe.",
            })
          : t({
              fr: "Crée ton compte pour rejoindre la ligue de la semaine et te mesurer aux autres joueurs !",
              en: "Create your account to join this week's league and compete with other players!",
            })}
      </MascotSays>
      {!disabled && (
        <a
          href={hrefFor("profile")}
          className="press flex min-h-14 w-full max-w-sm items-center justify-center rounded-2xl bg-accent px-6 text-base font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          {t({ fr: "Rejoindre les ligues", en: "Join the leagues" })}
        </a>
      )}
    </section>
  );
}

function League({
  name,
  avatarUrl,
  userId,
  xp,
  now,
}: {
  name: string;
  avatarUrl: string | null;
  userId: string;
  xp: number;
  now: number;
}) {
  const t = useT();
  const [view, setView] = useState<View>({ status: "loading" });
  const [announced, setAnnounced] = useState(() => announcedPreference.load());

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const client = await loadClient();
        const me = await syncLeague(client, { name, avatarUrl }, xp);
        const members = await fetchGroup(client, me.groupId);
        if (alive) setView({ status: "ready", me, members });
      } catch (error) {
        if (!alive) return;
        setView((current) =>
          // Hors ligne : on garde le dernier classement affiché.
          current.status === "ready"
            ? current
            : {
                status:
                  error instanceof LeaguesUnavailableError
                    ? "unavailable"
                    : "error",
              },
        );
      }
    };
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [name, avatarUrl, xp]);

  if (view.status === "loading") {
    return (
      <p className="text-center font-bold text-subtle">
        {t({ fr: "Chargement…", en: "Loading…" })}
      </p>
    );
  }
  if (view.status !== "ready") {
    return (
      <MascotSays mood="think">
        {view.status === "unavailable"
          ? t({
              fr: "Les ligues ne sont pas encore activées sur le serveur. Reviens un peu plus tard !",
              en: "Leagues aren't enabled on the server yet. Come back a bit later!",
            })
          : t({
              fr: "Impossible de charger le classement. Vérifie ta connexion, puis réessaie.",
              en: "Couldn't load the leaderboard. Check your connection, then try again.",
            })}
      </MascotSays>
    );
  }

  const { me } = view;
  const outcome = outcomeOf(me);
  return (
    <>
      {outcome && announced !== me.week && (
        <Announcement
          me={me}
          onClose={() => {
            announcedPreference.save(me.week);
            setAnnounced(me.week);
          }}
        />
      )}
      <Standings me={me} members={view.members} userId={userId} now={now} />
      <TrophyCase />
    </>
  );
}

/** « Ligue Or », « Gold league ». */
function leagueName(division: Division, locale: Locale): string {
  return locale === "en"
    ? `${division.name.en} league`
    : `Ligue ${division.name.fr}`;
}

/** Bilan de la semaine passée : montée, descente ou maintien. */
function announcement(
  outcome: ReturnType<typeof outcomeOf>,
  me: LeagueMember,
  locale: Locale,
): string {
  const division = divisionOf(me.division).name[locale];
  const place = me.previousRank;
  if (locale === "en") {
    const rank =
      place !== null ? ` You finished ${ordinal(place)} last week.` : "";
    return outcome === "promoted"
      ? `Well done, you move up to the ${division} league!${rank}`
      : outcome === "demoted"
        ? `You move down to the ${division} league. This week, we climb back together!${rank}`
        : `You stay in the ${division} league.${rank} Aim for the top ${String(PROMOTE)}!`;
  }
  const rank =
    place !== null
      ? ` Tu as fini ${String(place)}${place === 1 ? "er" : "e"} la semaine dernière.`
      : "";
  return outcome === "promoted"
    ? `Bravo, tu montes en ligue ${division} !${rank}`
    : outcome === "demoted"
      ? `Tu redescends en ligue ${division}. Cette semaine, on remonte ensemble !${rank}`
      : `Tu restes en ligue ${division}.${rank} Vise le top ${String(PROMOTE)} !`;
}

/** 1st, 2nd, 3rd, 4th, 11th, 21st… */
function ordinal(n: number): string {
  const tens = n % 100;
  const suffix =
    tens >= 11 && tens <= 13
      ? "th"
      : n % 10 === 1
        ? "st"
        : n % 10 === 2
          ? "nd"
          : n % 10 === 3
            ? "rd"
            : "th";
  return `${String(n)}${suffix}`;
}

function Announcement({
  me,
  onClose,
}: {
  me: LeagueMember;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const outcome = outcomeOf(me);
  const text = announcement(outcome, me, locale);
  return (
    <section className="flex flex-col items-center gap-4 rounded-3xl border-2 border-border bg-surface p-6 text-center">
      <MascotSays mood={outcome === "promoted" ? "cheer" : "encourage"}>
        {text}
      </MascotSays>
      <Button onClick={onClose}>
        {t({ fr: "Continuer", en: "Continue" })}
      </Button>
    </section>
  );
}

function Standings({
  me,
  members,
  userId,
  now,
}: {
  me: LeagueMember;
  members: readonly LeagueMember[];
  userId: string;
  now: number;
}) {
  const t = useT();
  const locale = useLocale();
  const ranked = useMemo(() => {
    // Ma ligne vient de l'envoi le plus récent : elle remplace celle du groupe.
    const others = members.filter((m) => m.userId !== userId);
    return rankMembers([...others, me]);
  }, [members, me, userId]);
  const division = divisionOf(me.division);
  const size = ranked.length;
  const next = me.division < TOP_DIVISION ? divisionOf(me.division + 1) : null;

  return (
    <section aria-labelledby="league-title" className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-4 rounded-3xl border-2 border-border bg-surface p-6 text-center">
        <ol aria-label="Divisions" className="flex items-end gap-1.5 sm:gap-3">
          {DIVISIONS.map((d, i) => (
            <li key={d.color} title={leagueName(d, locale)}>
              <LeagueShield
                division={i}
                size={i === me.division ? 64 : 34}
                muted={i > me.division}
              />
              <span className="sr-only">
                {t(d.name)}
                {i === me.division
                  ? t({ fr: " (ta ligue)", en: " (your league)" })
                  : ""}
              </span>
            </li>
          ))}
        </ol>
        <h2 id="league-title" className="text-2xl font-black text-text">
          {leagueName(division, locale)}
        </h2>
        <p className="text-sm font-semibold text-subtle">
          {next
            ? t({
                fr: `Les ${String(PROMOTE)} premiers montent en ligue ${next.name.fr}.`,
                en: `The top ${String(PROMOTE)} move up to the ${next.name.en} league.`,
              })
            : t({
                fr: "La plus haute ligue : reste dans le top !",
                en: "The highest league: stay at the top!",
              })}{" "}
          {t({
            fr: `Fin dans ${timeLeft(now, "fr")}.`,
            en: `Ends in ${timeLeft(now, "en")}.`,
          })}
        </p>
      </div>

      {size === 1 && (
        <p className="text-center text-sm font-semibold text-subtle">
          {t({
            fr: "Tu ouvres ton groupe : d'autres joueurs te rejoignent au fil de la semaine.",
            en: "You're first in your group: other players will join during the week.",
          })}
        </p>
      )}

      <ol className="flex flex-col gap-1.5">
        {ranked.map((member, i) => {
          const rank = i + 1;
          const zone = zoneOf(rank, size, member.division, member.xp);
          const previous = ranked[i - 1];
          const previousZone = previous
            ? zoneOf(rank - 1, size, previous.division, previous.xp)
            : null;
          const mine = member.userId === userId;
          return (
            <Fragment key={member.userId}>
              {previousZone === "promote" && zone !== "promote" && (
                <ZoneLine kind="promote" />
              )}
              {zone === "demote" && previousZone !== "demote" && rank > 1 && (
                <ZoneLine kind="demote" />
              )}
              <li
                aria-current={mine ? "true" : undefined}
                className={`flex min-h-16 items-center gap-3 rounded-2xl px-3 sm:gap-4 sm:px-4 ${
                  mine ? "border-2 border-accent/60 bg-accent/10" : ""
                }`}
              >
                <span
                  className={`w-7 text-center text-lg font-black tabular-nums ${
                    zone === "promote"
                      ? "text-success"
                      : zone === "demote"
                        ? "text-error"
                        : "text-subtle"
                  }`}
                >
                  {rank}
                </span>
                <Avatar name={member.name} url={member.avatarUrl} size={44} />
                <span className="min-w-0 flex-1 truncate font-extrabold text-text">
                  {member.name}
                  {mine && (
                    <span className="text-subtle">
                      {t({ fr: " (toi)", en: " (you)" })}
                    </span>
                  )}
                </span>
                <span className="font-black text-subtle tabular-nums">
                  {member.xp} XP
                </span>
              </li>
            </Fragment>
          );
        })}
      </ol>
      <p className="text-center text-xs text-subtle">
        {t({
          fr: `En fin de semaine, les ${String(PROMOTE)} premiers montent ; dans les groupes de plus de 10 joueurs, les ${String(DEMOTE)} derniers descendent, comme ceux qui n'ont pas joué.`,
          en: `At the end of the week, the top ${String(PROMOTE)} move up; in groups of more than 10 players, the bottom ${String(DEMOTE)} move down, as do those who didn't play.`,
        })}
      </p>
    </section>
  );
}

function ZoneLine({ kind }: { kind: "promote" | "demote" }) {
  const promote = kind === "promote";
  const t = useT();
  const Icon = promote ? ChevronsUp : ChevronsDown;
  return (
    <li
      aria-hidden="true"
      className={`flex items-center gap-2 py-1 text-xs font-extrabold tracking-wider uppercase ${
        promote ? "text-success" : "text-error"
      }`}
    >
      <span className="h-0.5 flex-1 rounded-full bg-current opacity-40" />
      <Icon size={16} />
      {promote
        ? t({ fr: "Zone de montée", en: "Promotion zone" })
        : t({ fr: "Zone de descente", en: "Demotion zone" })}
      <Icon size={16} />
      <span className="h-0.5 flex-1 rounded-full bg-current opacity-40" />
    </li>
  );
}
