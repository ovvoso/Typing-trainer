import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { useUserData } from "../sync/userData";
import {
  badgeProgress,
  CATEGORIES,
  RARITY_NAMES,
  RARITY_ORDER,
  type BadgeProgress,
  type Rarity,
} from "./badges";
import { Medal } from "./Medal";
import { useT } from "../../shared/i18n";

const RARITY_CHIPS: Readonly<Record<Rarity, string>> = {
  bronze:
    "bg-[#cd7f32]/20 text-[color-mix(in_oklab,#cd7f32_35%,var(--color-text))]",
  silver: "bg-[#c3ccd5]/20 text-subtle",
  gold: "bg-accent/20 text-accent-ink",
  diamond: "bg-info/20 text-info-ink",
  legendary: "bg-purple/20 text-xp-ink",
  mythic:
    "bg-[linear-gradient(90deg,#22d3ee33,#ff5fa233,#ffc80033)] text-text ring-1 ring-[#ff5fa2]/50",
};

function useBadges(): BadgeProgress[] {
  const data = useUserData();
  return useMemo(() => badgeProgress(data), [data]);
}

function BadgeCard({ badge, value, earned }: BadgeProgress) {
  const t = useT();
  const percent = Math.round((value / badge.target) * 100);
  return (
    <li
      className={`flex flex-col items-center gap-2 rounded-3xl border-2 p-4 text-center ${earned ? "border-border bg-surface" : "border-dashed border-border"}`}
      title={t(badge.description)}
    >
      <Medal badge={badge} earned={earned} size={84} />
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tracking-wider uppercase ${RARITY_CHIPS[badge.rarity]}`}
      >
        {t(RARITY_NAMES[badge.rarity])}
      </span>
      <span
        className={`leading-tight font-black ${earned ? "text-text" : "text-subtle"}`}
      >
        {t(badge.name)}
      </span>
      <span className="text-xs text-subtle">{t(badge.description)}</span>
      {!earned && (
        <div className="mt-auto flex w-full items-center gap-2 pt-1">
          <div
            role="progressbar"
            aria-label={t({
              fr: `${badge.name.fr} : ${badge.description.fr}`,
              en: `${badge.name.en}: ${badge.description.en}`,
            })}
            aria-valuemin={0}
            aria-valuemax={badge.target}
            aria-valuenow={value}
            className="h-2 flex-1 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${String(percent)}%` }}
            />
          </div>
          <span className="text-[11px] font-bold text-subtle tabular-nums">
            {value}/{badge.target}
          </span>
        </div>
      )}
      {earned && (
        <span className="sr-only">{t({ fr: "Obtenu", en: "Earned" })}</span>
      )}
    </li>
  );
}

/** Collection complète des badges, classés par catégorie. */
export function BadgesSection({ showTitle = true }: { showTitle?: boolean }) {
  const t = useT();
  const badges = useBadges();
  const earned = badges.filter((b) => b.earned).length;

  return (
    <section aria-labelledby="badges-title" className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2
          id="badges-title"
          className={showTitle ? "text-2xl font-black text-text" : "sr-only"}
        >
          Badges
        </h2>
        <span className="text-sm font-bold text-subtle tabular-nums">
          {t({
            fr: `${String(earned)} / ${String(badges.length)} obtenus`,
            en: `${String(earned)} / ${String(badges.length)} earned`,
          })}
        </span>
      </div>
      {CATEGORIES.map((category) => {
        const items = badges.filter((b) => b.badge.category === category.id);
        const done = items.filter((b) => b.earned).length;
        return (
          <section
            key={category.id}
            aria-label={t(category.title)}
            className="flex flex-col gap-3"
          >
            <h3 className="flex items-baseline justify-between px-1 text-sm font-extrabold tracking-wider text-subtle uppercase">
              {t(category.title)}
              <span className="tabular-nums">
                {done} / {items.length}
              </span>
            </h3>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => (
                <BadgeCard key={item.badge.id} {...item} />
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}

/** Aperçu pour le profil : badges obtenus et lien vers la collection. */
export function BadgesPreview() {
  const t = useT();
  const badges = useBadges();
  const earned = badges.filter((b) => b.earned);
  // Les plus rares d'abord.
  const shown = [...earned]
    .sort(
      (a, b) =>
        RARITY_ORDER.indexOf(a.badge.rarity) -
        RARITY_ORDER.indexOf(b.badge.rarity),
    )
    .slice(0, 8);

  return (
    <section className="flex flex-col gap-3 rounded-3xl border-2 border-border bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-black text-text">
          {t({ fr: "Mes badges", en: "My badges" })}
        </h2>
        <a
          href={hrefFor("badges")}
          className="flex items-center gap-1 text-sm font-bold text-info-ink hover:underline"
        >
          {earned.length} / {badges.length}
          <ChevronRight size={18} aria-hidden="true" />
        </a>
      </div>
      {shown.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {shown.map(({ badge }) => (
            <li
              key={badge.id}
              title={t({
                fr: `${badge.name.fr} : ${badge.description.fr}`,
                en: `${badge.name.en}: ${badge.description.en}`,
              })}
            >
              <Medal badge={badge} earned size={56} />
              <span className="sr-only">{t(badge.name)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-subtle">
          {t({
            fr: "Termine ta première leçon pour gagner ton premier badge.",
            en: "Finish your first lesson to earn your first badge.",
          })}
        </p>
      )}
    </section>
  );
}
