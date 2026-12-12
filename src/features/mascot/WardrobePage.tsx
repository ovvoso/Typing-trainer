import { useState, type ReactNode } from "react";
import { Ban, Check, Crown, Lock } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { PageHeader } from "../../shared/ui/PageHeader";
import { levelFor } from "../rewards/rewards";
import { Mascot } from "./Mascot";
import {
  isItemUnlocked,
  NO_OUTFIT,
  OUTFIT_ITEMS,
  outfitStore,
  SLOTS,
  useOutfit,
  type Outfit,
  type OutfitItem,
  type Slot,
} from "./outfit";
import { useT } from "../../shared/i18n";

interface Props {
  xp: number;
  pro: boolean;
}

const GOLD = "bg-[#ffc21a] text-[#5c3d00]";

/**
 * Garde-robe de Clac : choisir un accessoire par emplacement. Les
 * accessoires pas encore débloqués s'essaient sur l'aperçu, sans être
 * gardés.
 */
export function WardrobePage({ xp, pro }: Props) {
  const t = useT();
  const level = levelFor(xp).level;
  const worn = useOutfit();
  // Essayage d'un accessoire pas encore disponible.
  const [trying, setTrying] = useState<OutfitItem | null>(null);
  const dressed =
    worn.head !== null || worn.eyes !== null || worn.neck !== null;
  const preview: Outfit = trying ? { ...worn, [trying.slot]: trying.id } : worn;

  const choose = (slot: Slot, item: OutfitItem | null) => {
    if (item && !isItemUnlocked(item, level, pro)) {
      setTrying(item);
      return;
    }
    setTrying(null);
    outfitStore.set({ ...worn, [slot]: item?.id ?? null });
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
          {trying ? (
            <>
              <p className="text-lg font-black text-text">
                {t({
                  fr: `${trying.name.fr} : essayage`,
                  en: `${trying.name.en}: trying on`,
                })}
              </p>
              <p className="font-semibold text-subtle">
                {trying.unlock === "pro"
                  ? t({
                      fr: "Avec frappe Pro, Clac garde cet accessoire.",
                      en: "With frappe Pro, Clac keeps this accessory.",
                    })
                  : t({
                      fr: `Disponible au niveau ${String(trying.unlock.level)}. Tu es niveau ${String(level)} : continue tes leçons !`,
                      en: `Available at level ${String(trying.unlock.level)}. You are level ${String(level)}: keep up your lessons!`,
                    })}
              </p>
              {trying.unlock === "pro" && (
                <a
                  href={hrefFor("pro")}
                  className={`press flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 font-extrabold tracking-wide uppercase [--press:#b98500] ${GOLD}`}
                >
                  <Crown size={20} aria-hidden="true" fill="currentColor" />
                  {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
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
                  fr: `Niveau ${String(level)} : de nouveaux accessoires se débloquent en progressant.`,
                  en: `Level ${String(level)}: new accessories unlock as you progress.`,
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

      {SLOTS.map(({ slot, label }) => (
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
            {OUTFIT_ITEMS.filter((item) => item.slot === slot).map((item) => {
              const open = isItemUnlocked(item, level, pro);
              return (
                <li key={item.id}>
                  <Tile
                    label={t(item.name)}
                    selected={worn[slot] === item.id || trying?.id === item.id}
                    lock={
                      open
                        ? null
                        : item.unlock === "pro"
                          ? "pro"
                          : t({
                              fr: `Niveau ${String(item.unlock.level)}`,
                              en: `Level ${String(item.unlock.level)}`,
                            })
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
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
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
  /** Niveau requis ou frappe Pro (accessoire à essayer seulement). */
  lock?: string | null;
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
          className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-black ${
            lock === "pro" ? GOLD : "bg-border text-text"
          }`}
        >
          {lock === "pro" ? (
            <Crown size={12} aria-hidden="true" fill="currentColor" />
          ) : (
            <Lock size={12} aria-hidden="true" />
          )}
          {lock === "pro" ? "frappe Pro" : lock}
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
