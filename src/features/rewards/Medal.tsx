import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDown,
  ArrowUp,
  AtSign,
  Briefcase,
  Calculator,
  AudioLines,
  CalendarCheck,
  CaseSensitive,
  Code,
  Coffee,
  Crosshair,
  Crown,
  Flame,
  Gauge,
  Globe,
  GraduationCap,
  Hand,
  Hash,
  Headset,
  Languages,
  Lock,
  Mountain,
  Newspaper,
  Parentheses,
  PenLine,
  Quote,
  Scale,
  Scroll,
  SpellCheck,
  Star,
  Stethoscope,
  Store,
  Table,
  Timer,
  Zap,
} from "lucide-react";
import type { Badge, BadgeCategory, Rarity } from "./badges";

/** Métal du contour : clair, moyen, sombre. */
const METALS: Readonly<Record<Rarity, readonly [string, string, string]>> = {
  bronze: ["#f6c08e", "#cd7f32", "#7a4416"],
  silver: ["#ffffff", "#c3ccd5", "#66717d"],
  gold: ["#fff3b0", "#ffc800", "#a86b00"],
  diamond: ["#eafcff", "#7fdcff", "#2f6fd0"],
  legendary: ["#ffe1ff", "#d68cff", "#5b22a8"],
  mythic: ["#fff7d6", "#ff5fa2", "#3b1a8f"],
};

/** Métal irisé des badges mythiques : cyan, rose, or, violet. */
const MYTHIC_STOPS: readonly (readonly [number, string])[] = [
  [0, "#c4f6ff"],
  [0.3, "#22d3ee"],
  [0.55, "#ff5fa2"],
  [0.78, "#ffc800"],
  [1, "#6d28d9"],
];

const CATEGORY_LOOKS: Readonly<
  Record<BadgeCategory, { Icon: LucideIcon; color: string }>
> = {
  chapters: { Icon: GraduationCap, color: "var(--color-success)" },
  tracks: { Icon: Briefcase, color: "var(--color-info)" },
  legends: { Icon: Crown, color: "var(--color-yellow)" },
  streak: { Icon: Flame, color: "var(--color-streak)" },
  quests: { Icon: Scroll, color: "var(--color-indigo)" },
  xp: { Icon: Zap, color: "var(--color-purple)" },
  lessons: { Icon: GraduationCap, color: "var(--color-success)" },
  stars: { Icon: Star, color: "var(--color-yellow)" },
  speed: { Icon: Gauge, color: "var(--color-info)" },
  accuracy: { Icon: Crosshair, color: "var(--color-teal)" },
  time: { Icon: Timer, color: "var(--color-red)" },
};

/** Illustration et couleur de chaque chapitre (comme sur la carte). */
const CHAPTER_LOOKS: Readonly<
  Record<string, { Icon: LucideIcon; color: string }>
> = {
  home: { Icon: Hand, color: "var(--color-success)" },
  top: { Icon: ArrowUp, color: "var(--color-info)" },
  bottom: { Icon: ArrowDown, color: "var(--color-purple)" },
  sounds: { Icon: AudioLines, color: "var(--color-teal)" },
  accents: { Icon: Languages, color: "var(--color-pink)" },
  daily: { Icon: Coffee, color: "var(--color-streak)" },
  world: { Icon: Globe, color: "var(--color-info)" },
  sentences: { Icon: CaseSensitive, color: "var(--color-purple)" },
  spelling: { Icon: SpellCheck, color: "var(--color-red)" },
  numbers: { Icon: Hash, color: "var(--color-teal)" },
  symbols: { Icon: Parentheses, color: "var(--color-indigo)" },
  dictations: { Icon: PenLine, color: "var(--color-success)" },
  wisdom: { Icon: Quote, color: "var(--color-yellow)" },
  digital: { Icon: AtSign, color: "var(--color-info)" },
  code: { Icon: Code, color: "var(--color-indigo)" },
  speed: { Icon: Zap, color: "var(--color-red)" },
  endurance: { Icon: Mountain, color: "var(--color-yellow)" },
  expert: { Icon: Crown, color: "var(--color-purple)" },
};

/** Illustration de chaque parcours métier (comme sur la page des parcours). */
const TRACK_LOOKS: Readonly<
  Record<string, { Icon: LucideIcon; color: string }>
> = {
  secretariat: { Icon: Briefcase, color: "var(--color-info)" },
  saisie: { Icon: Table, color: "var(--color-success)" },
  code: { Icon: Code, color: "var(--color-purple)" },
  etudes: { Icon: GraduationCap, color: "var(--color-streak)" },
  client: { Icon: Headset, color: "var(--color-teal)" },
  compta: { Icon: Calculator, color: "var(--color-success)" },
  juridique: { Icon: Scale, color: "var(--color-indigo)" },
  medical: { Icon: Stethoscope, color: "var(--color-red)" },
  redaction: { Icon: Newspaper, color: "var(--color-pink)" },
  commerce: { Icon: Store, color: "var(--color-yellow)" },
};

function lookFor(badge: Badge): { Icon: LucideIcon; color: string } {
  if (badge.metric.startsWith("track:")) {
    const look = TRACK_LOOKS[badge.metric.slice("track:".length)];
    if (look) return look;
  }
  if (badge.metric === "perfectDays") {
    return { Icon: CalendarCheck, color: "var(--color-pink)" };
  }
  if (badge.metric.startsWith("chapter:")) {
    const look = CHAPTER_LOOKS[badge.metric.slice("chapter:".length)];
    if (look) return look;
  }
  return CATEGORY_LOOKS[badge.category];
}

/** Sommets d'un polygone régulier (ou d'une étoile si `inner` est donné). */
function polygon(
  points: number,
  outer: number,
  inner = outer,
  rotation = -90,
): string {
  const total = inner === outer ? points : points * 2;
  return Array.from({ length: total }, (_, i) => {
    const r = inner !== outer && i % 2 === 1 ? inner : outer;
    const angle = ((rotation + (360 / total) * i) * Math.PI) / 180;
    return `${(60 + r * Math.cos(angle)).toFixed(2)},${(60 + r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

/** Forme de la médaille selon la rareté. */
function Shape({
  rarity,
  size,
  ...rest
}: {
  rarity: Rarity;
  size: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
}) {
  switch (rarity) {
    case "bronze":
      return <circle cx="60" cy="60" r={size} {...rest} />;
    case "silver":
      return (
        <polygon
          points={polygon(6, size * 1.08, undefined, -90)}
          strokeLinejoin="round"
          {...rest}
        />
      );
    case "gold":
      return (
        <polygon
          points={polygon(8, size * 1.05, undefined, -67.5)}
          strokeLinejoin="round"
          {...rest}
        />
      );
    case "diamond":
      return (
        <polygon
          points={polygon(10, size * 1.1, size * 0.93)}
          strokeLinejoin="round"
          {...rest}
        />
      );
    case "legendary":
      return (
        <polygon
          points={polygon(12, size * 1.12, size * 0.9)}
          strokeLinejoin="round"
          {...rest}
        />
      );
    case "mythic":
      return (
        <polygon
          points={polygon(16, size * 1.16, size * 0.9)}
          strokeLinejoin="round"
          {...rest}
        />
      );
  }
}

/**
 * Médaille dessinée d'un badge : rubans, contour en métal selon la rareté,
 * cœur aux couleurs de la catégorie, reflet. Grisée et cadenassée tant
 * qu'elle n'est pas obtenue.
 */
export function Medal({
  badge,
  earned,
  size = 88,
}: {
  badge: Badge;
  earned: boolean;
  size?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const { Icon, color } = lookFor(badge);
  const [light, mid, dark] = METALS[badge.rarity];
  const mythic = badge.rarity === "mythic";
  const rare =
    badge.rarity === "diamond" || badge.rarity === "legendary" || mythic;
  const filled =
    badge.category === "streak" ||
    badge.category === "xp" ||
    badge.category === "stars";

  return (
    <svg
      viewBox="0 0 120 132"
      width={size}
      height={(size * 132) / 120}
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${earned ? "" : "opacity-60 grayscale"}`}
    >
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
          {mythic ? (
            MYTHIC_STOPS.map(([offset, stop]) => (
              <stop key={offset} offset={offset} stopColor={stop} />
            ))
          ) : (
            <>
              <stop offset="0" stopColor={light} />
              <stop offset="0.45" stopColor={mid} />
              <stop offset="1" stopColor={dark} />
            </>
          )}
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="0.35" cy="0.3" r="0.85">
          <stop
            offset="0"
            style={{ stopColor: `color-mix(in oklab, ${color}, white 35%)` }}
          />
          <stop offset="0.6" style={{ stopColor: color }} />
          <stop
            offset="1"
            style={{ stopColor: `color-mix(in oklab, ${color}, black 35%)` }}
          />
        </radialGradient>
        <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: `color-mix(in oklab, ${color}, black 25%)` }}
          />
          <stop
            offset="1"
            style={{ stopColor: `color-mix(in oklab, ${color}, black 45%)` }}
          />
        </linearGradient>
      </defs>

      {/* Rayons derrière les médailles rares. */}
      {rare && earned && (
        <g opacity="0.55" className={mythic ? "medal-rays" : undefined}>
          {Array.from({ length: mythic ? 16 : 12 }, (_, i) => (
            <polygon
              key={i}
              points={mythic ? "60,60 55,-6 65,-6" : "60,60 56,2 64,2"}
              fill={mythic ? (MYTHIC_STOPS[(i % 4) + 1]?.[1] ?? mid) : mid}
              transform={`rotate(${String(i * (mythic ? 22.5 : 30))} 60 60)`}
            />
          ))}
        </g>
      )}
      {/* Étincelles des badges mythiques. */}
      {mythic && earned && (
        <g fill="#fff">
          {(
            [
              [14, 18, 5],
              [104, 22, 4],
              [108, 92, 5],
              [10, 86, 3.5],
            ] as const
          ).map(([x, y, r]) => (
            <path
              key={`${String(x)}-${String(y)}`}
              d={`M${String(x)} ${String(y - r * 2)} Q${String(x)} ${String(y)} ${String(x + r * 2)} ${String(y)} Q${String(x)} ${String(y)} ${String(x)} ${String(y + r * 2)} Q${String(x)} ${String(y)} ${String(x - r * 2)} ${String(y)} Q${String(x)} ${String(y)} ${String(x)} ${String(y - r * 2)} Z`}
              className="medal-sparkle"
            />
          ))}
        </g>
      )}

      {/* Rubans. */}
      <polygon
        points="38,84 54,92 44,130 34,120 24,124"
        fill={`url(#${uid}-ribbon)`}
      />
      <polygon
        points="82,84 66,92 76,130 86,120 96,124"
        fill={`url(#${uid}-ribbon)`}
      />

      {/* Ombre portée, contour en métal, cœur coloré. */}
      <g transform="translate(0 4)" opacity="0.25">
        <Shape rarity={badge.rarity} size={50} fill="#000" />
      </g>
      <Shape
        rarity={badge.rarity}
        size={50}
        fill={`url(#${uid}-metal)`}
        stroke={dark}
        strokeWidth={1.5}
      />
      <Shape
        rarity={badge.rarity}
        size={40}
        fill={`url(#${uid}-core)`}
        stroke={light}
        strokeWidth={2}
      />

      {/* Reflet. */}
      <ellipse
        cx="46"
        cy="38"
        rx="20"
        ry="10"
        fill="#fff"
        opacity="0.22"
        transform="rotate(-30 46 38)"
      />

      <Icon
        x={40}
        y={40}
        width={40}
        height={40}
        color="#fff"
        strokeWidth={2.4}
        className={filled ? "fill-white/90" : ""}
      />

      {!earned && (
        <g>
          <circle
            cx="88"
            cy="92"
            r="14"
            fill="var(--color-surface)"
            stroke="var(--color-border)"
            strokeWidth="3"
          />
          <Lock
            x={80}
            y={84}
            width={16}
            height={16}
            color="var(--color-subtle)"
            strokeWidth={2.6}
          />
        </g>
      )}
    </svg>
  );
}
