import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CalendarCheck,
  Crown,
  Lock,
  Medal,
  Mountain,
  Rocket,
} from "lucide-react";
import { divisionOf } from "./leagues";
import type { SpecialId, Trophy as TrophyData } from "./trophies";

type Metal = readonly [light: string, mid: string, dark: string];

/** Métal de la coupe : or, argent ou bronze selon la place. */
const PLACE_METALS: Readonly<Record<1 | 2 | 3, Metal>> = {
  1: ["#fff3b0", "#ffc800", "#a86b00"],
  2: ["#ffffff", "#c3ccd5", "#5f6b78"],
  3: ["#f6c08e", "#cd7f32", "#6e3b12"],
};

/** Trophées spéciaux : leur propre métal et leur emblème. */
const SPECIALS: Readonly<
  Record<SpecialId, { metal: Metal; Icon: LucideIcon; base: string }>
> = {
  promotion: {
    metal: ["#d5fff4", "#2fd3b5", "#0b6b5a"],
    Icon: Rocket,
    base: "#0e7c66",
  },
  summit: {
    metal: ["#f3e6ff", "#ce82ff", "#5b22a8"],
    Icon: Mountain,
    base: "#6d28d9",
  },
  victories: {
    metal: ["#fff3b0", "#ffc800", "#a86b00"],
    Icon: Crown,
    base: "#c62828",
  },
  regular: {
    metal: ["#e3f8ff", "#1cb0f6", "#0b5f8a"],
    Icon: CalendarCheck,
    base: "#0b5f8a",
  },
  veteran: {
    metal: ["#ffe1ec", "#ff5fa2", "#8a1748"],
    Icon: Medal,
    base: "#8a1748",
  },
};

/**
 * Coupe d'une vitrine : bol en métal (place ou trophée spécial), socle aux
 * couleurs de la ligue, chiffre de la place ou emblème. Grisée et
 * cadenassée tant qu'elle n'est pas gagnée.
 */
export function Trophy({
  trophy,
  earned,
  size = 72,
}: {
  trophy: TrophyData;
  earned: boolean;
  size?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const special = trophy.kind === "special" ? SPECIALS[trophy.id] : null;
  const [light, mid, dark] = special
    ? special.metal
    : PLACE_METALS[trophy.kind === "podium" ? trophy.place : 1];
  const base = special
    ? special.base
    : divisionOf(trophy.kind === "podium" ? trophy.division : 0).color;
  const Icon = special?.Icon;

  return (
    <svg
      viewBox="0 0 120 132"
      width={size}
      height={(size * 132) / 120}
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${earned ? "" : "opacity-50 grayscale"}`}
    >
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.3" stopColor={mid} />
          <stop offset="0.5" stopColor={light} />
          <stop offset="0.75" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${uid}-base`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: `color-mix(in oklab, ${base}, white 10%)` }}
          />
          <stop
            offset="1"
            style={{ stopColor: `color-mix(in oklab, ${base}, black 35%)` }}
          />
        </linearGradient>
      </defs>

      {/* Ombre au sol. */}
      <ellipse cx="60" cy="126" rx="34" ry="4.5" fill="#000" opacity="0.18" />

      {/* Anses. */}
      <path
        d="M30 30 C12 30 10 56 34 62 M90 30 C108 30 110 56 86 62"
        fill="none"
        stroke={dark}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M30 30 C12 30 10 56 34 62 M90 30 C108 30 110 56 86 62"
        fill="none"
        stroke={`url(#${uid}-metal)`}
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Pied et tige. */}
      <path d="M52 84 H68 L66 98 H54 Z" fill={`url(#${uid}-metal)`} />
      <ellipse cx="60" cy="90" rx="10" ry="3.5" fill={dark} opacity="0.5" />

      {/* Socle aux couleurs de la ligue, avec sa plaque. */}
      <path d="M34 98 H86 L92 122 H28 Z" fill={`url(#${uid}-base)`} />
      <rect
        x="44"
        y="104"
        width="32"
        height="11"
        rx="2"
        fill={light}
        stroke={dark}
        strokeWidth="1.5"
      />
      <path d="M60 106 L64 109.5 L60 113 L56 109.5 Z" fill={base} />

      {/* Bol de la coupe. */}
      <path
        d="M26 18 H94 V40 C94 66 78 84 60 86 C42 84 26 66 26 40 Z"
        fill={`url(#${uid}-metal)`}
        stroke={dark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse
        cx="60"
        cy="18"
        rx="34"
        ry="6"
        fill={dark}
        stroke={dark}
        strokeWidth="2"
      />
      <ellipse cx="60" cy="17" rx="30" ry="3.5" fill={mid} opacity="0.6" />

      {/* Reflet. */}
      <path
        d="M36 28 C36 52 42 66 50 74"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* Médaillon : chiffre de la place, ou emblème du trophée. */}
      <circle
        cx="62"
        cy="46"
        r="17"
        fill={light}
        stroke={dark}
        strokeWidth="2"
      />
      {Icon ? (
        <Icon
          x={50}
          y={34}
          width={24}
          height={24}
          color={dark}
          strokeWidth={2.6}
        />
      ) : (
        <text
          x="62"
          y="55"
          textAnchor="middle"
          fontSize="26"
          fontWeight="900"
          fill={dark}
          style={{ fontFamily: "inherit" }}
        >
          {trophy.kind === "podium" ? trophy.place : ""}
        </text>
      )}

      {!earned && (
        <g>
          <circle
            cx="92"
            cy="96"
            r="13"
            fill="var(--color-surface)"
            stroke="var(--color-border)"
            strokeWidth="3"
          />
          <Lock
            x={85}
            y={89}
            width={14}
            height={14}
            color="var(--color-subtle)"
            strokeWidth={2.6}
          />
        </g>
      )}
    </svg>
  );
}
