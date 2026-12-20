import { useMemo, useState, type ReactNode } from "react";
import {
  Ban,
  CalendarHeart,
  Check,
  Crown,
  Gift,
  GraduationCap,
  Lock,
} from "lucide-react";
import { hrefFor } from "../../app/routes";
import { PageHeader } from "../../shared/ui/PageHeader";
import { INTL_LOCALES, useLocale, useT, type Text } from "../../shared/i18n";
import { levelFor } from "../rewards/rewards";
import { Mascot } from "./Mascot";
import {
  activeEvents,
  currentWindow,
  eventById,
  formatDay,
  type EventId,
} from "./events";
import {
  collectableEvent,
  collectItem,
  familyOf,
  isItemUnlocked,
  NO_OUTFIT,
  OUTFIT_ITEMS,
  outfitStore,
  SLOTS,
  useCollected,
  useOutfit,
  type Access,
  type Family,
  type ItemId,
  type Outfit,
  type OutfitItem,
  type Slot,
} from "./outfit";

interface Props {
  xp: number;
  pro: boolean;
  /** Offre Classe : formateur abonné ou élève d'une classe. */
  classes: boolean;
}

const GOLD = "bg-[#ffc21a] text-[#5c3d00]";

const FILTERS: readonly { id: Family | "all"; label: Text }[] = [
  { id: "all", label: { fr: "Tous", en: "All" } },
  { id: "level", label: { fr: "Niveaux", en: "Levels" } },
  { id: "event", label: { fr: "Fêtes", en: "Holidays" } },
  { id: "pro", label: { fr: "Pro", en: "Pro" } },
  { id: "class", label: { fr: "Classe", en: "Class" } },
];

function eventOf(item: OutfitItem): EventId | null {
  const { unlock } = item;
  return typeof unlock === "object" && "event" in unlock ? unlock.event : null;
}

function levelOf(item: OutfitItem): number | null {
  const { unlock } = item;
  return typeof unlock === "object" && "level" in unlock ? unlock.level : null;
}

/**
 * Garde-robe de Clac : choisir un accessoire par emplacement. Les
 * accessoires pas encore à soi s'essaient sur l'aperçu, sans être gardés ;
 * ceux d'une fête en cours se récupèrent d'un clic et restent ensuite.
 */
export function WardrobePage({ xp, pro, classes }: Props) {
  const t = useT();
  const locale = INTL_LOCALES[useLocale()];
  const level = levelFor(xp).level;
  const worn = useOutfit();
  const collected = useCollected();
  // La date ne change pas pendant la visite de la page.
  const [now] = useState(() => new Date());
  const [filter, setFilter] = useState<Family | "all">("all");
  // Essayage d'un accessoire pas encore disponible.
  const [trying, setTrying] = useState<OutfitItem | null>(null);
  // Accessoire de fête tout juste récupéré.
  const [gift, setGift] = useState<OutfitItem | null>(null);
  const access: Access = { level, pro, classes, collected };
  const owned = OUTFIT_ITEMS.filter((item) =>
    isItemUnlocked(item, access),
  ).length;
  const events = useMemo(() => activeEvents(now), [now]);
  const dressed =
    worn.head !== null || worn.eyes !== null || worn.neck !== null;
  const preview: Outfit = trying ? { ...worn, [trying.slot]: trying.id } : worn;

  const wear = (slot: Slot, id: ItemId | null) => {
    outfitStore.set({ ...worn, [slot]: id });
  };

  const choose = (slot: Slot, item: OutfitItem | null) => {
    setGift(null);
    if (item && !isItemUnlocked(item, access)) {
      if (collectableEvent(item, now)) {
        collectItem(item.id as ItemId);
        setTrying(null);
        setGift(item);
        wear(slot, item.id as ItemId);
        return;
      }
      setTrying(item);
      return;
    }
    setTrying(null);
    wear(slot, (item?.id as ItemId | undefined) ?? null);
  };

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title={t({ fr: "La garde-robe de Clac", en: "Clac's wardrobe" })}
        description={t({
          fr: "Habille Clac à ton goût : il porte sa tenue dans toute l'app.",
          en: "Dress Clac your way: he wears his outfit everywhere in the app.",
        })}
      />

      {events.map((event) => {
        const window = currentWindow(event.id, now);
        const items = OUTFIT_ITEMS.filter((i) => eventOf(i) === event.id);
        const left = items.filter((i) => !collected.has(i.id)).length;
        return (
          <aside
            key={event.id}
            className="flex items-center gap-4 rounded-3xl border-2 border-[#ff5fa2]/40 bg-[#ff5fa2]/10 p-4"
          >
            <Gift
              size={36}
              aria-hidden="true"
              className="shrink-0 text-[#c2185b]"
            />
            <div className="flex min-w-0 flex-col">
              <p className="text-lg font-black text-text">
                {t({
                  fr: `C'est la fête : ${event.name.fr} !`,
                  en: `Holiday time: ${event.name.en}!`,
                })}
              </p>
              <p className="font-semibold text-subtle">
                {left > 0
                  ? t({
                      fr: `${String(left)} accessoire${left > 1 ? "s" : ""} à récupérer gratuitement jusqu'au ${window ? formatDay(window.end, locale) : ""}. Ils restent ensuite à toi pour toujours.`,
                      en: `${String(left)} free accessor${left > 1 ? "ies" : "y"} to collect until ${window ? formatDay(window.end, locale) : ""}. They stay yours forever.`,
                    })
                  : t({
                      fr: "Tu as récupéré tous ses accessoires, bravo !",
                      en: "You collected all its accessories, well done!",
                    })}
              </p>
            </div>
          </aside>
        );
      })}

      <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-border bg-surface p-6 sm:flex-row sm:gap-8">
        <Mascot
          key={`${preview.head ?? ""}-${preview.eyes ?? ""}-${preview.neck ?? ""}`}
          mood="cheer"
          size={150}
          outfit={preview}
          className="shrink-0"
        />
        <div
          className="flex flex-col items-center gap-3 text-center sm:items-start sm:text-left"
          aria-live="polite"
        >
          {gift ? (
            <>
              <p className="text-lg font-black text-text">
                {t({
                  fr: `${gift.name.fr} récupéré !`,
                  en: `${gift.name.en} collected!`,
                })}
              </p>
              <p className="font-semibold text-subtle">
                {t({
                  fr: "Cadeau de fête : il est à toi pour toujours.",
                  en: "A holiday gift: it's yours forever.",
                })}
              </p>
            </>
          ) : trying ? (
            <>
              <p className="text-lg font-black text-text">
                {t({
                  fr: `${trying.name.fr} : essayage`,
                  en: `${trying.name.en}: trying on`,
                })}
              </p>
              <p className="font-semibold text-subtle">
                {t(lockedMessage(trying, level))}
              </p>
              {(trying.unlock === "pro" || trying.unlock === "class") && (
                <a
                  href={hrefFor("pro")}
                  className={`press flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 font-extrabold tracking-wide uppercase [--press:#b98500] ${GOLD}`}
                >
                  <Crown size={20} aria-hidden="true" fill="currentColor" />
                  {trying.unlock === "pro"
                    ? t({
                        fr: "Découvrir frappe Pro",
                        en: "Discover frappe Pro",
                      })
                    : t({
                        fr: "Découvrir l'offre Classe",
                        en: "Discover the Class plan",
                      })}
                </a>
              )}
            </>
          ) : (
            <>
              <p className="text-lg font-black text-text">
                {dressed
                  ? t({ fr: "Trop classe, merci !", en: "So stylish, thanks!" })
                  : t({
                      fr: "Choisis-moi un accessoire !",
                      en: "Pick an accessory for me!",
                    })}
              </p>
              <p className="font-semibold text-subtle">
                {t({
                  fr: `Niveau ${String(level)} : ${String(owned)} accessoires sur ${String(OUTFIT_ITEMS.length)}. Monte de niveau, passe Pro ou reviens pendant les fêtes pour en avoir plus.`,
                  en: `Level ${String(level)}: ${String(owned)} of ${String(OUTFIT_ITEMS.length)} accessories. Level up, go Pro or come back on holidays for more.`,
                })}
              </p>
              {dressed && (
                <button
                  type="button"
                  onClick={() => {
                    outfitStore.set(NO_OUTFIT);
                  }}
                  className="text-sm font-bold text-info-ink underline-offset-4 hover:underline"
                >
                  {t({ fr: "Tout enlever", en: "Remove all" })}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label={t({
          fr: "Filtrer les accessoires",
          en: "Filter accessories",
        })}
        className="flex flex-wrap gap-2"
      >
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => {
              setFilter(id);
            }}
            className={`min-h-11 rounded-full border-2 px-4 text-sm font-extrabold ${
              filter === id
                ? "border-accent bg-accent text-on-accent"
                : "border-border bg-surface text-text hover:bg-border/40"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {SLOTS.map(({ slot, label }) => {
        const items = OUTFIT_ITEMS.filter(
          (item) =>
            item.slot === slot &&
            (filter === "all" || familyOf(item) === filter),
        );
        if (items.length === 0) return null;
        return (
          <section
            key={slot}
            aria-labelledby={`slot-${slot}`}
            className="flex flex-col gap-3"
          >
            <h2 id={`slot-${slot}`} className="text-xl font-black text-text">
              {t(label)}
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <li>
                <Tile
                  label={t({ fr: "Rien", en: "Nothing" })}
                  selected={worn[slot] === null && trying?.slot !== slot}
                  onClick={() => {
                    choose(slot, null);
                  }}
                >
                  <Ban size={40} aria-hidden="true" className="text-subtle" />
                </Tile>
              </li>
              {items.map((item) => (
                <li key={item.id}>
                  <Tile
                    label={t(item.name)}
                    selected={worn[slot] === item.id || trying?.id === item.id}
                    lock={
                      isItemUnlocked(item, access)
                        ? null
                        : lockBadge(item, now, t)
                    }
                    onClick={() => {
                      choose(slot, item);
                    }}
                  >
                    <Mascot
                      size={72}
                      outfit={{ ...NO_OUTFIT, [slot]: item.id }}
                    />
                  </Tile>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}

/** Pourquoi l'accessoire essayé n'est pas encore à soi. */
function lockedMessage(item: OutfitItem, level: number): Text {
  const event = eventOf(item);
  if (event) {
    const { name, season } = eventById(event);
    return {
      fr: `Accessoire de ${name.fr} : il revient ${season.fr}, à récupérer gratuitement.`,
      en: `${name.en} accessory: it comes back ${season.en}, free to collect.`,
    };
  }
  if (item.unlock === "pro") {
    return {
      fr: "Avec frappe Pro, Clac garde cet accessoire.",
      en: "With frappe Pro, Clac keeps this accessory.",
    };
  }
  if (item.unlock === "class") {
    return {
      fr: "Réservé à l'offre Classe : formateurs abonnés et leurs élèves.",
      en: "Class plan only: subscribed teachers and their students.",
    };
  }
  const needed = String(levelOf(item) ?? 0);
  return {
    fr: `Disponible au niveau ${needed}. Tu es niveau ${String(level)} : continue tes leçons !`,
    en: `Available at level ${needed}. You are level ${String(level)}: keep up your lessons!`,
  };
}

interface Badge {
  kind: "pro" | "class" | "level" | "event" | "gift";
  text: string;
}

function lockBadge(
  item: OutfitItem,
  now: Date,
  t: (text: Text) => string,
): Badge {
  if (item.unlock === "pro") return { kind: "pro", text: "frappe Pro" };
  if (item.unlock === "class") {
    return { kind: "class", text: t({ fr: "Classe", en: "Class" }) };
  }
  const event = eventOf(item);
  if (event) {
    return collectableEvent(item, now)
      ? { kind: "gift", text: t({ fr: "À récupérer", en: "Collect" }) }
      : { kind: "event", text: t(eventById(event).name) };
  }
  const needed = String(levelOf(item) ?? 0);
  return {
    kind: "level",
    text: t({ fr: `Niveau ${needed}`, en: `Level ${needed}` }),
  };
}

const BADGE_STYLE: Readonly<Record<Badge["kind"], string>> = {
  pro: GOLD,
  class: "bg-[#58cc02] text-[#173d00]",
  level: "bg-border text-text",
  event: "bg-[#ff5fa2]/20 text-text",
  gift: "bg-[#c2185b] text-white",
};

function BadgeIcon({ kind }: { kind: Badge["kind"] }) {
  const props = { size: 12, "aria-hidden": true } as const;
  switch (kind) {
    case "pro":
      return <Crown {...props} fill="currentColor" />;
    case "class":
      return <GraduationCap {...props} />;
    case "event":
      return <CalendarHeart {...props} />;
    case "gift":
      return <Gift {...props} />;
    case "level":
      return <Lock {...props} />;
  }
}

function Tile({
  label,
  selected,
  lock = null,
  onClick,
  children,
}: {
  label: string;
  selected: boolean;
  /** Ce qu'il faut pour l'avoir (accessoire à essayer seulement). */
  lock?: Badge | null;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`press relative flex h-full w-full flex-col items-center gap-1 rounded-2xl border-2 border-b-4 bg-surface p-3 [--press:var(--color-border)] ${
        selected ? "border-accent bg-accent/10" : "border-border"
      }`}
    >
      <span className="flex h-20 items-center justify-center">{children}</span>
      <span className="text-sm font-extrabold text-text">{label}</span>
      {lock && (
        <span
          className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-black ${BADGE_STYLE[lock.kind]}`}
        >
          <BadgeIcon kind={lock.kind} />
          {lock.text}
        </span>
      )}
      {selected && !lock && (
        <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-accent text-on-accent">
          <Check size={14} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
