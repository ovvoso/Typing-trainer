import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CastId } from "./castIds";

/**
 * Les amis de Clac, placés le long de la carte des leçons (Clac reste la
 * mascotte principale). Dessinés en SVG, animés en CSS par des
 * transformations seulement ; les animations s'arrêtent hors de l'écran et
 * quand l'utilisateur limite les animations.
 */

const INK = "#2b1d00";
const WHITE = "#ffffff";
const CHEEK = "#ff8a9b";
const PINK = "#ff86d0";
const BLUE = "#1cb0f6";
const BLUE_DARK = "#0f8fcc";
const ORANGE = "#ff9600";
const ORANGE_DARK = "#e07f00";
const YELLOW = "#ffc800";
const TEAL = "#2bd2bc";
const TEAL_DARK = "#1ba897";
const RED = "#ff4b4b";
const PURPLE = "#ce82ff";
const PURPLE_DARK = "#a95fe0";
const GREY = "#e9eef2";
const GREY_DARK = "#b8c3cc";
const STEEL = "#8a96a3";
const SCREEN = "#173a5e";
const GLOW = "#bdf3ff";

const LINE = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" } as const;

function Eyes({ y, gap = 12, r = 8 }: { y: number; gap?: number; r?: number }) {
  return (
    <g className="mascot-eyes">
      {[60 - gap, 60 + gap].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r * 0.85} ry={r} fill={WHITE} {...LINE} />
          <circle cx={x + 1} cy={y + 1.5} r={r * 0.5} fill={INK} />
          <circle cx={x + 2.5} cy={y - 1} r={r * 0.18} fill={WHITE} />
        </g>
      ))}
    </g>
  );
}

function Cheeks({ y, gap = 22 }: { y: number; gap?: number }) {
  return (
    <>
      <ellipse
        cx={60 - gap}
        cy={y}
        rx={5}
        ry={3.5}
        fill={CHEEK}
        opacity={0.8}
      />
      <ellipse
        cx={60 + gap}
        cy={y}
        rx={5}
        ry={3.5}
        fill={CHEEK}
        opacity={0.8}
      />
    </>
  );
}

function Smile({
  y,
  width = 7,
  color = INK,
}: {
  y: number;
  width?: number;
  color?: string;
}) {
  return (
    <path
      d={`M${String(60 - width)} ${String(y)} Q60 ${String(y + 7)} ${String(60 + width)} ${String(y)}`}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}

/** Bras : contour, couleur, main. `className` pour l'animer. */
function Arm({
  d,
  hand,
  color,
  className,
}: {
  d: string;
  hand: readonly [number, number];
  color: string;
  className?: string;
}) {
  return (
    <g className={className}>
      <path
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={hand[0]} cy={hand[1]} r={5.5} fill={color} {...LINE} />
    </g>
  );
}

/** Souris d'ordinateur, la queue en câble qui frétille. */
function Mouse() {
  return (
    <g className="mascot-bob">
      <circle cx={36} cy={42} r={11} fill={PINK} {...LINE} />
      <circle cx={84} cy={42} r={11} fill={PINK} {...LINE} />
      <g className="cast-wag">
        <path
          d="M60 30 C60 16 74 8 84 14 C94 20 102 14 104 4"
          fill="none"
          stroke={INK}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <path
          d="M60 30 C60 16 74 8 84 14 C94 20 102 14 104 4"
          fill="none"
          stroke={STEEL}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </g>
      <path
        d="M60 28 C88 28 96 54 96 82 C96 106 80 120 60 120 C40 120 24 106 24 82 C24 54 32 28 60 28 Z"
        fill={GREY}
        {...LINE}
      />
      <path
        d="M30 102 C40 116 80 116 90 102 C84 116 72 120 60 120 C48 120 36 116 30 102 Z"
        fill={GREY_DARK}
      />
      <path d="M60 30 L60 54 M29 58 Q60 66 91 58" fill="none" {...LINE} />
      <rect x={55} y={36} width={10} height={15} rx={5} fill={PINK} {...LINE} />
      <Eyes y={80} />
      <Cheeks y={94} />
      <Smile y={95} width={6} />
    </g>
  );
}

/** Écran d'ordinateur : le visage s'affiche à l'écran ; il fait coucou. */
function Screen() {
  return (
    <g className="mascot-bob">
      <rect x={50} y={86} width={20} height={16} fill={BLUE_DARK} {...LINE} />
      <rect
        x={32}
        y={100}
        width={56}
        height={12}
        rx={6}
        fill={BLUE}
        {...LINE}
      />
      <Arm
        d="M102 60 Q116 52 114 38"
        hand={[114, 38]}
        color={BLUE}
        className="cast-wave"
      />
      <Arm d="M18 62 Q6 72 9 86" hand={[9, 86]} color={BLUE} />
      <rect
        x={14}
        y={22}
        width={92}
        height={68}
        rx={13}
        fill={BLUE}
        {...LINE}
      />
      <rect
        x={23}
        y={31}
        width={74}
        height={50}
        rx={7}
        fill={SCREEN}
        {...LINE}
      />
      <g className="mascot-eyes">
        <rect x={41} y={42} width={11} height={17} rx={5.5} fill={GLOW} />
        <rect x={68} y={42} width={11} height={17} rx={5.5} fill={GLOW} />
      </g>
      <ellipse cx={35} cy={64} rx={5} ry={3} fill={CHEEK} opacity={0.6} />
      <ellipse cx={85} cy={64} rx={5} ry={3} fill={CHEEK} opacity={0.6} />
      <Smile y={66} width={8} color={GLOW} />
      <circle cx={60} cy={86} r={2} fill={GLOW} />
    </g>
  );
}

/** Crayon : il se balance comme s'il écrivait. */
function Pencil() {
  return (
    <g className="cast-sway">
      <Arm d="M44 70 Q30 76 28 90" hand={[28, 90]} color={ORANGE} />
      <Arm d="M76 70 Q92 62 94 48" hand={[94, 48]} color={ORANGE} />
      <path d="M44 100 L76 100 L60 124 Z" fill="#ffd9a8" {...LINE} />
      <path d="M54.5 115.5 L65.5 115.5 L60 124 Z" fill={INK} />
      <rect x={44} y={34} width={32} height={66} fill={ORANGE} {...LINE} />
      <path d="M55 36 V98 M65 36 V98" stroke={ORANGE_DARK} strokeWidth={2.5} />
      <rect
        x={42}
        y={26}
        width={36}
        height={11}
        rx={2}
        fill={GREY_DARK}
        {...LINE}
      />
      <path
        d="M44 28 V8 Q44 4 50 4 H70 Q76 4 76 8 V28 Z"
        fill={PINK}
        {...LINE}
      />
      <Eyes y={56} gap={8} r={6.5} />
      <Cheeks y={68} gap={12} />
      <Smile y={70} width={5} />
    </g>
  );
}

/** Tasse : la vapeur monte doucement. */
function Mug() {
  return (
    <g className="mascot-bob">
      {[44, 60, 76].map((x, i) => (
        <path
          key={x}
          d={`M${String(x)} 40 q-6 -8 0 -15 q6 -7 0 -15`}
          fill="none"
          stroke={GREY_DARK}
          strokeWidth={4}
          strokeLinecap="round"
          className="cast-steam"
          style={{ animationDelay: `${String(i * 0.6)}s` }}
        />
      ))}
      <path
        d="M90 62 Q112 60 110 80 Q108 98 86 96"
        fill="none"
        stroke={INK}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d="M90 62 Q112 60 110 80 Q108 98 86 96"
        fill="none"
        stroke={TEAL}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M26 50 H94 L89 108 Q88 120 78 120 H42 Q32 120 31 108 Z"
        fill={TEAL}
        {...LINE}
      />
      <path
        d="M33 104 Q60 114 87 104 L86 110 Q84 118 78 118 H42 Q36 118 34 110 Z"
        fill={TEAL_DARK}
      />
      <ellipse cx={60} cy={50} rx={34} ry={8} fill="#8a5a3b" {...LINE} />
      <Eyes y={76} />
      <Cheeks y={90} />
      <Smile y={91} width={6} />
    </g>
  );
}

/** Fusée : elle flotte, la flamme danse. */
function Rocket() {
  return (
    <g className="mascot-bob">
      <path
        d="M52 100 Q60 130 68 100 Z"
        fill={ORANGE}
        className="cast-flicker"
      />
      <path d="M40 70 L22 98 L42 94 Z" fill={BLUE} {...LINE} />
      <path d="M80 70 L98 98 L78 94 Z" fill={BLUE} {...LINE} />
      <rect
        x={46}
        y={92}
        width={28}
        height={10}
        rx={3}
        fill={STEEL}
        {...LINE}
      />
      <path
        d="M60 6 C82 22 86 54 80 94 H40 C34 54 38 22 60 6 Z"
        fill={RED}
        {...LINE}
      />
      <path
        d="M60 6 C69 13 74 21 77 30 H43 C46 21 51 13 60 6 Z"
        fill={YELLOW}
        {...LINE}
      />
      <Eyes y={52} gap={10} r={7} />
      <Cheeks y={65} gap={16} />
      <Smile y={67} width={5} />
      <circle cx={60} cy={82} r={4} fill={WHITE} {...LINE} />
    </g>
  );
}

/** Robot : l'antenne clignote, il salue. */
function Robot() {
  return (
    <g className="mascot-bob">
      <path d="M60 30 V16" {...LINE} />
      <circle
        cx={60}
        cy={12}
        r={6}
        fill={RED}
        {...LINE}
        className="cast-light"
      />
      <rect
        x={45}
        y={110}
        width={10}
        height={12}
        rx={3}
        fill={PURPLE_DARK}
        {...LINE}
      />
      <rect
        x={65}
        y={110}
        width={10}
        height={12}
        rx={3}
        fill={PURPLE_DARK}
        {...LINE}
      />
      <Arm d="M38 92 Q26 98 26 110" hand={[26, 110]} color={PURPLE} />
      <Arm
        d="M82 92 Q98 86 98 72"
        hand={[98, 72]}
        color={PURPLE}
        className="cast-wave"
      />
      <rect
        x={36}
        y={84}
        width={48}
        height={30}
        rx={9}
        fill={PURPLE}
        {...LINE}
      />
      <path
        d="M60 104 C52 98 52 92 56 92 C58 92 60 94 60 95 C60 94 62 92 64 92 C68 92 68 98 60 104 Z"
        fill={PINK}
      />
      <rect x={52} y={78} width={16} height={8} fill={PURPLE_DARK} {...LINE} />
      <rect
        x={17}
        y={46}
        width={10}
        height={20}
        rx={4}
        fill={PURPLE_DARK}
        {...LINE}
      />
      <rect
        x={93}
        y={46}
        width={10}
        height={20}
        rx={4}
        fill={PURPLE_DARK}
        {...LINE}
      />
      <rect
        x={24}
        y={28}
        width={72}
        height={54}
        rx={15}
        fill={PURPLE}
        {...LINE}
      />
      <rect x={33} y={38} width={54} height={34} rx={10} fill="#2a1f3d" />
      <g className="mascot-eyes">
        <circle cx={48} cy={53} r={6} fill="#7af0ff" />
        <circle cx={72} cy={53} r={6} fill="#7af0ff" />
      </g>
      <Smile y={63} width={7} color="#7af0ff" />
    </g>
  );
}

const DRAWINGS: Readonly<Record<CastId, () => ReactNode>> = {
  mouse: Mouse,
  screen: Screen,
  pencil: Pencil,
  mug: Mug,
  rocket: Rocket,
  robot: Robot,
};

interface Props {
  id: CastId;
  /** Largeur en pixels. */
  size?: number;
  /** Chapitre verrouillé : en gris et immobile. */
  asleep?: boolean;
  className?: string;
}

/** Un ami de Clac, décoratif. Animé seulement lorsqu'il est à l'écran. */
export function CastMember({
  id,
  size = 112,
  asleep = false,
  className = "",
}: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (asleep || !element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry?.isIntersecting ?? false);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [asleep]);

  const Drawing = DRAWINGS[id];
  return (
    <svg
      ref={ref}
      viewBox="0 0 120 132"
      width={size}
      height={(size * 132) / 120}
      aria-hidden="true"
      data-cast={id}
      data-paused={asleep || !visible ? "" : undefined}
      className={`mascot overflow-visible ${asleep ? "opacity-45 grayscale" : ""} ${className}`}
    >
      <ellipse cx={60} cy={126} rx={38} ry={7} fill="#000" opacity={0.08} />
      <Drawing />
    </svg>
  );
}
