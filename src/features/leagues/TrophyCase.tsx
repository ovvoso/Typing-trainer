import { useEffect, useMemo, useState, type ReactNode } from "react";
import { loadClient } from "../account/client";
import { useT } from "../../shared/i18n";
import { fetchResults, LeaguesUnavailableError, type WeekResult } from "./api";
import { DIVISIONS } from "./leagues";
import { LeagueShield } from "./LeagueShield";
import { Trophy } from "./Trophy";
import { showcase, type TrophyCount } from "./trophies";

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; results: WeekResult[] };

/**
 * Vitrine de trophées : les coupes gagnées semaine après semaine, ligue par
 * ligue, et les trophées spéciaux.
 */
export function TrophyCase() {
  const t = useT();
  const [view, setView] = useState<View>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const results = await fetchResults(await loadClient());
        if (alive) setView({ status: "ready", results });
      } catch (error) {
        if (!alive) return;
        setView({
          status:
            error instanceof LeaguesUnavailableError ? "unavailable" : "error",
        });
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  const shown = useMemo(
    () => showcase(view.status === "ready" ? view.results : []),
    [view],
  );

  return (
    <section
      aria-labelledby="trophies-title"
      className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-surface p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="trophies-title" className="text-xl font-black text-text">
          {t({ fr: "Ma vitrine de trophées", en: "My trophy case" })}
        </h2>
        {view.status === "ready" && (
          <span className="text-sm font-extrabold text-subtle">
            {t({
              fr: `${String(shown.total)} trophée${shown.total > 1 ? "s" : ""}`,
              en: `${String(shown.total)} troph${shown.total === 1 ? "y" : "ies"}`,
            })}
          </span>
        )}
      </div>

      {view.status === "loading" ? (
        <p className="font-bold text-subtle">
          {t({ fr: "Chargement…", en: "Loading…" })}
        </p>
      ) : view.status === "unavailable" || view.status === "error" ? (
        <p className="text-sm font-semibold text-subtle">
          {view.status === "unavailable"
            ? t({
                fr: "La vitrine arrive bientôt sur le serveur.",
                en: "The trophy case is coming soon to the server.",
              })
            : t({
                fr: "Impossible de charger tes trophées pour le moment.",
                en: "Couldn't load your trophies right now.",
              })}
        </p>
      ) : (
        <>
          <p className="text-sm font-semibold text-subtle">
            {view.results.length === 0
              ? t({
                  fr: "Finis sur le podium de ton groupe cette semaine pour gagner ta première coupe !",
                  en: "Finish on your group's podium this week to win your first cup!",
                })
              : t({
                  fr: "Une coupe à chaque podium de fin de semaine, dans chaque ligue.",
                  en: "A cup for each end-of-week podium, in every league.",
                })}
          </p>

          <Shelf title={t({ fr: "Trophées spéciaux", en: "Special trophies" })}>
            {shown.specials.map((item) => (
              <TrophyItem key={item.trophy.id} item={item} />
            ))}
          </Shelf>

          <div className="grid gap-4 sm:grid-cols-2">
            {[...DIVISIONS.keys()].reverse().map((division) => (
              <Shelf
                key={division}
                title={t({
                  fr: `Ligue ${DIVISIONS[division]?.name.fr ?? ""}`,
                  en: `${DIVISIONS[division]?.name.en ?? ""} league`,
                })}
                division={division}
              >
                {shown.podium
                  .filter(
                    ({ trophy }) =>
                      trophy.kind === "podium" && trophy.division === division,
                  )
                  .map((item) => (
                    <TrophyItem key={item.trophy.id} item={item} compact />
                  ))}
              </Shelf>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** Une étagère de la vitrine. */
function Shelf({
  title,
  division,
  children,
}: {
  title: string;
  division?: number;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 text-sm font-black tracking-wider text-subtle uppercase">
        {division !== undefined && (
          <LeagueShield division={division} size={22} />
        )}
        {title}
      </h3>
      <ul className="flex flex-wrap items-end gap-x-3 gap-y-2 px-2">
        {children}
      </ul>
      {/* La planche, en bois. */}
      <div
        aria-hidden="true"
        className="h-2.5 rounded-full bg-[linear-gradient(#b07a45,#7a4a22)] shadow-[0_3px_0_rgba(0,0,0,0.15)]"
      />
    </section>
  );
}

function TrophyItem({
  item,
  compact = false,
}: {
  item: TrophyCount;
  compact?: boolean;
}) {
  const t = useT();
  const { trophy, count, earned } = item;
  const special = trophy.kind === "special" ? trophy : null;
  const label = special
    ? t({
        fr: `${special.name.fr} : ${special.description.fr}`,
        en: `${special.name.en}: ${special.description.en}`,
      })
    : t(trophy.name);
  return (
    <li
      title={label}
      className={`relative flex flex-col items-center gap-1 text-center ${compact ? "w-20" : "w-24"}`}
    >
      <Trophy trophy={trophy} earned={earned} size={compact ? 56 : 64} />
      {earned && count > 1 && (special === null || special.target === 1) && (
        <span className="absolute top-0 right-1 rounded-full bg-accent px-1.5 text-xs font-black text-on-accent">
          ×{count}
        </span>
      )}
      <span
        aria-hidden="true"
        className={`text-xs leading-tight font-extrabold ${earned ? "text-text" : "text-subtle"}`}
      >
        {special
          ? t(special.name)
          : trophy.kind === "podium"
            ? t({
                fr: trophy.place === 1 ? "1re" : `${String(trophy.place)}e`,
                en: ["1st", "2nd", "3rd"][trophy.place - 1] ?? "",
              })
            : ""}
      </span>
      {special && special.target > 1 && !earned && (
        <span className="text-[11px] font-bold text-subtle tabular-nums">
          {count} / {special.target}
        </span>
      )}
      <span className="sr-only">{label}</span>
    </li>
  );
}
