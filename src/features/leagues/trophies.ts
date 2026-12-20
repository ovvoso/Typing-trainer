import type { Text } from "../../shared/i18n";
import type { WeekResult } from "./api";
import { DIVISIONS, PROMOTE, TOP_DIVISION } from "./leagues";

/**
 * Vitrine de trophées des ligues, déduite des résultats des semaines
 * passées : une coupe par place du podium dans chaque ligue, et des
 * trophées spéciaux (montées, sommet, victoires, fidélité).
 */

export type Place = 1 | 2 | 3;

export type SpecialId =
  "promotion" | "summit" | "victories" | "regular" | "veteran";

export type Trophy =
  | { kind: "podium"; id: string; division: number; place: Place; name: Text }
  | {
      kind: "special";
      id: SpecialId;
      name: Text;
      description: Text;
      /** Nombre de fois qu'il faut le faire. */
      target: number;
    };

const PLACES: readonly Place[] = [1, 2, 3];

const PLACE_NAMES: Readonly<Record<Place, Text>> = {
  1: { fr: "1re place", en: "1st place" },
  2: { fr: "2e place", en: "2nd place" },
  3: { fr: "3e place", en: "3rd place" },
};

export const PODIUM_TROPHIES: readonly Trophy[] = DIVISIONS.flatMap(
  (division, index) =>
    PLACES.map((place): Trophy => ({
      kind: "podium",
      id: `podium-${String(index)}-${String(place)}`,
      division: index,
      place,
      name: {
        fr: `${PLACE_NAMES[place].fr}, ligue ${division.name.fr}`,
        en: `${PLACE_NAMES[place].en}, ${division.name.en} league`,
      },
    })),
);

export const SPECIAL_TROPHIES: readonly (Trophy & { kind: "special" })[] = [
  {
    kind: "special",
    id: "promotion",
    name: { fr: "Fusée", en: "Rocket" },
    description: {
      fr: `Finis dans les ${String(PROMOTE)} premiers et monte de ligue`,
      en: `Finish in the top ${String(PROMOTE)} and move up a league`,
    },
    target: 1,
  },
  {
    kind: "special",
    id: "summit",
    name: { fr: "Sommet", en: "Summit" },
    description: {
      fr: "Joue une semaine en ligue Diamant",
      en: "Play a week in the Diamond league",
    },
    target: 1,
  },
  {
    kind: "special",
    id: "victories",
    name: { fr: "Triple couronne", en: "Triple crown" },
    description: {
      fr: "Finis 1er de ton groupe 3 semaines",
      en: "Finish 1st in your group for 3 weeks",
    },
    target: 3,
  },
  {
    kind: "special",
    id: "regular",
    name: { fr: "Fidèle des ligues", en: "League regular" },
    description: {
      fr: "Gagne de l'XP en ligue 10 semaines",
      en: "Earn league XP for 10 weeks",
    },
    target: 10,
  },
  {
    kind: "special",
    id: "veteran",
    name: { fr: "Vétéran", en: "Veteran" },
    description: {
      fr: "Gagne de l'XP en ligue 52 semaines",
      en: "Earn league XP for 52 weeks",
    },
    target: 52,
  },
];

export interface TrophyCount {
  trophy: Trophy;
  /** Fois obtenu (podium, montées) ou avancement (spéciaux à paliers). */
  count: number;
  earned: boolean;
}

export interface Showcase {
  podium: TrophyCount[];
  specials: TrophyCount[];
  /** Trophées obtenus, répétitions comprises. */
  total: number;
}

/** La vitrine d'un joueur d'après ses semaines passées. */
export function showcase(results: readonly WeekResult[]): Showcase {
  // Une semaine sans XP ne rapporte rien (groupe où personne n'a joué).
  const played = results.filter((r) => r.xp > 0);
  const podium = PODIUM_TROPHIES.map((trophy): TrophyCount => {
    const count =
      trophy.kind === "podium"
        ? played.filter(
            (r) => r.division === trophy.division && r.rank === trophy.place,
          ).length
        : 0;
    return { trophy, count, earned: count > 0 };
  });
  const values: Readonly<Record<SpecialId, number>> = {
    promotion: played.filter(
      (r) => r.rank <= PROMOTE && r.division < TOP_DIVISION,
    ).length,
    summit: results.filter((r) => r.division === TOP_DIVISION).length,
    victories: played.filter((r) => r.rank === 1).length,
    regular: played.length,
    veteran: played.length,
  };
  const specials = SPECIAL_TROPHIES.map((trophy): TrophyCount => {
    const value = values[trophy.id];
    return {
      trophy,
      // Les trophées à paliers comptent l'avancement jusqu'à l'objectif.
      count: trophy.target > 1 ? Math.min(value, trophy.target) : value,
      earned: value >= trophy.target,
    };
  });
  const total =
    podium.reduce((sum, p) => sum + p.count, 0) +
    specials.reduce(
      (sum, s) =>
        sum +
        (s.earned
          ? s.trophy.kind === "special" && s.trophy.target > 1
            ? 1
            : s.count
          : 0),
      0,
    );
  return { podium, specials, total };
}
