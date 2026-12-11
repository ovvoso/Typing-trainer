import { useId, useState, type ReactNode } from "react";
import { useT } from "../../shared/i18n";
import { MASCOT_NAME, mascotLine, type Moment } from "./messages";
import { useOutfit, type Outfit } from "./outfit";
import { OutfitPiece } from "./Outfit";

/**
 * Clac, la mascotte de frappe : une touche de clavier jaune, avec de grands
 * yeux, qui accompagne l'utilisateur. Dessinée en SVG et animée en CSS
 * (transformations seulement, donc sans recalcul de mise en page) : rien à
 * télécharger, et les animations s'arrêtent si l'utilisateur les limite.
 */

export type Mood =
  /** Au repos : sourire, léger balancement. */
  | "happy"
  /** Grande joie : bras levés, sauts, étincelles. */
  | "cheer"
  /** Salut de la main (accueil). */
  | "wave"
  /** Encouragement après un échec : sourcils levés, poing serré. */
  | "encourage"
  /** Réflexion : regarde en l'air. */
  | "think";

const INK = "#2b1d00";
const TOP_LIGHT = "#ffe27a";
const TOP = "#ffc21a";
const SIDE = "#eb9e00";
const SIDE_DARK = "#c77d00";
const CHEEK = "#ff8a9b";
const TIP = "#ff6b8b";

type Point = readonly [number, number];

interface Pose {
  left: string;
  right: string;
  /** Position des mains (bout des bras). */
  hands: readonly [Point, Point];
}

const DOWN_LEFT = "M23 72 Q11 80 13 92";
const DOWN_RIGHT = "M97 72 Q109 80 107 92";

const POSES: Readonly<Record<Mood, Pose>> = {
  happy: {
    left: DOWN_LEFT,
    right: DOWN_RIGHT,
    hands: [
      [13, 92],
      [107, 92],
    ],
  },
  cheer: {
    left: "M23 62 Q9 50 11 34",
    right: "M97 62 Q111 50 109 34",
    hands: [
      [11, 34],
      [109, 34],
    ],
  },
  wave: {
    left: DOWN_LEFT,
    right: "M97 64 Q113 54 111 38",
    hands: [
      [13, 92],
      [111, 38],
    ],
  },
  encourage: {
    left: DOWN_LEFT,
    right: "M97 70 Q113 66 109 52",
    hands: [
      [13, 92],
      [109, 52],
    ],
  },
  think: {
    left: DOWN_LEFT,
    right: "M97 76 Q92 90 76 86",
    hands: [
      [13, 92],
      [76, 86],
    ],
  },
};

/** Bras : contour sombre, puis la couleur du corps par-dessus, et la main. */
function Limb({
  d,
  hand,
  className,
}: {
  d: string;
  hand: Point;
  className?: string;
}) {
  return (
    <g className={className}>
      <path
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={SIDE}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle
        cx={hand[0]}
        cy={hand[1]}
        r={6}
        fill={TOP}
        stroke={INK}
        strokeWidth={3}
      />
    </g>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case "cheer":
    case "wave":
      return (
        <g>
          <path
            d="M49 70 Q60 90 71 70 Z"
            fill={INK}
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d="M53.5 79 Q60 75 66.5 79 Q60 87 53.5 79 Z" fill={TIP} />
        </g>
      );
    case "think":
      return <ellipse cx={63} cy={75} rx={3.5} ry={4.5} fill={INK} />;
    case "encourage":
      return (
        <path
          d="M51 72 Q60 80 69 72"
          fill="none"
          stroke={INK}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
    case "happy":
      return (
        <path
          d="M49 71 Q60 83 71 71"
          fill="none"
          stroke={INK}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
  }
}

function Eye({ cx, look }: { cx: number; look: Point }) {
  const [x, y] = look;
  return (
    <g>
      <ellipse
        cx={cx}
        cy={54}
        rx={11}
        ry={13}
        fill="#fff"
        stroke={INK}
        strokeWidth={2.5}
      />
      <ellipse cx={cx + x} cy={56 + y} rx={6.5} ry={7.5} fill={INK} />
      <circle cx={cx + x + 2.5} cy={52.5 + y} r={2.6} fill="#fff" />
      <circle cx={cx + x - 2} cy={60 + y} r={1.2} fill="#fff" />
    </g>
  );
}

const SPARKLE_COLORS = [
  "var(--color-accent)",
  "var(--color-pink)",
  "var(--color-info)",
];

function Sparkle({ x, y, index }: { x: number; y: number; index: number }) {
  const p = (dx: number, dy: number) => `${String(x + dx)} ${String(y + dy)}`;
  return (
    <path
      d={`M${p(0, -8)} Q${p(1, -1)} ${p(8, 0)} Q${p(1, 1)} ${p(0, 8)} Q${p(-1, 1)} ${p(-8, 0)} Q${p(-1, -1)} ${p(0, -8)} Z`}
      fill={SPARKLE_COLORS[index % SPARKLE_COLORS.length]}
      className="mascot-sparkle"
      style={{ animationDelay: `${String(index * 300)}ms` }}
    />
  );
}

/** Casquette et sifflet du coach (page du coach, conseils). */
function CoachGear({ hand }: { hand: Point }) {
  const [x, y] = hand;
  return (
    <>
      {/* Casquette : calotte rouge, visière, bouton. */}
      <path
        d="M27 27 Q27 3 60 3 Q93 3 93 27 Z"
        fill="#ff4b4b"
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M44 6 Q60 2 76 6 L72 26 L48 26 Z" fill="#fff" opacity={0.85} />
      <path
        d="M27 26 Q8 25 4 33 Q22 35 46 28 Z"
        fill="#d92f2f"
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle
        cx={60}
        cy={3}
        r={3.5}
        fill="#d92f2f"
        stroke={INK}
        strokeWidth={2}
      />
      {/* Sifflet dans la main. */}
      <g transform={`translate(${String(x)} ${String(y)}) rotate(-20)`}>
        <rect
          x={-2}
          y={-6}
          width={15}
          height={9}
          rx={3}
          fill="#cfd8e3"
          stroke={INK}
          strokeWidth={2}
        />
        <circle
          cx={0}
          cy={-1.5}
          r={5.5}
          fill="#cfd8e3"
          stroke={INK}
          strokeWidth={2}
        />
      </g>
    </>
  );
}

interface Props {
  mood?: Mood;
  /** Tenue de coach : casquette et sifflet. */
  coach?: boolean;
  /** Largeur en pixels. */
  size?: number;
  className?: string;
  /** Tenue imposée (aperçu) ; par défaut, celle choisie dans la garde-robe. */
  outfit?: Outfit;
}

/** La mascotte, décorative (le texte qui l'accompagne porte le message). */
export function Mascot({
  mood = "happy",
  coach = false,
  size = 120,
  className = "",
  outfit,
}: Props) {
  const id = useId();
  const chosen = useOutfit();
  const worn = outfit ?? chosen;
  const hat = coach ? null : worn.head;
  const pose = POSES[mood];
  const look: Point = mood === "think" ? [3, -5] : [0, 0];
  const motion =
    mood === "cheer"
      ? "mascot-jump"
      : mood === "encourage"
        ? "mascot-nod"
        : "mascot-bob";

  return (
    <svg
      viewBox="0 0 120 132"
      width={size}
      height={(size * 132) / 120}
      aria-hidden="true"
      className={`mascot overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={TOP_LIGHT} />
          <stop offset="0.55" stopColor={TOP} />
        </linearGradient>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.6" stopColor={SIDE} />
          <stop offset="1" stopColor={SIDE_DARK} />
        </linearGradient>
      </defs>

      <ellipse
        cx={60}
        cy={126}
        rx={30}
        ry={4.5}
        fill="#000"
        opacity={0.2}
        className={mood === "cheer" ? "mascot-shadow" : undefined}
      />
      <g className={motion}>
        {/* Antenne : un petit câble en boucle, comme celui d'un clavier. */}
        {!coach && !hat && (
          <>
            <path
              d="M60 22 C60 12 70 14 69 7 C68 1 60 1 61 -5"
              fill="none"
              stroke={INK}
              strokeWidth={3}
              strokeLinecap="round"
              className="mascot-antenna"
            />
            <circle
              cx={61}
              cy={-7}
              r={5.5}
              fill={TIP}
              stroke={INK}
              strokeWidth={2.5}
            />
          </>
        )}

        {/* Pieds */}
        <ellipse
          cx={43}
          cy={117}
          rx={12}
          ry={6.5}
          fill={SIDE_DARK}
          stroke={INK}
          strokeWidth={3}
        />
        <ellipse
          cx={77}
          cy={117}
          rx={12}
          ry={6.5}
          fill={SIDE_DARK}
          stroke={INK}
          strokeWidth={3}
        />

        <Limb d={pose.left} hand={pose.hands[0]} />
        <Limb
          d={pose.right}
          hand={pose.hands[1]}
          className={mood === "wave" ? "mascot-wave" : undefined}
        />

        {/* Corps : la touche, sa jupe plus sombre et sa face bombée. */}
        <rect
          x={19}
          y={26}
          width={82}
          height={90}
          rx={22}
          fill={`url(#${id}-side)`}
          stroke={INK}
          strokeWidth={3.5}
        />
        <rect
          x={25}
          y={20}
          width={70}
          height={82}
          rx={18}
          fill={`url(#${id}-top)`}
          stroke={INK}
          strokeWidth={3}
        />
        <path
          d="M33 30 Q36 25 44 25 L56 25"
          fill="none"
          stroke="#fff"
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.7}
        />

        {/* Visage */}
        {mood === "encourage" && (
          <g stroke={INK} strokeWidth={3} strokeLinecap="round">
            <path d="M37 37 L48 34" />
            <path d="M83 37 L72 34" />
          </g>
        )}
        <g className="mascot-eyes">
          <Eye cx={47} look={look} />
          <Eye cx={73} look={look} />
        </g>
        <ellipse cx={34} cy={72} rx={6} ry={4} fill={CHEEK} opacity={0.75} />
        <ellipse cx={86} cy={72} rx={6} ry={4} fill={CHEEK} opacity={0.75} />
        <Mouth mood={mood} />
        {worn.neck && <OutfitPiece id={worn.neck} />}
        {worn.eyes && <OutfitPiece id={worn.eyes} />}
        {hat && <OutfitPiece id={hat} />}
        {coach && <CoachGear hand={pose.hands[1]} />}
      </g>

      {mood === "cheer" && (
        <g>
          <Sparkle x={4} y={18} index={0} />
          <Sparkle x={116} y={12} index={1} />
          <Sparkle x={96} y={-8} index={2} />
        </g>
      )}
    </svg>
  );
}

/** La mascotte et sa bulle. */
export function MascotSays({
  mood,
  children,
  size = 112,
  coach = false,
}: {
  mood: Mood;
  children: ReactNode;
  size?: number;
  coach?: boolean;
}) {
  return (
    <div className="flex items-end justify-center gap-3">
      <Mascot mood={mood} coach={coach} size={size} className="shrink-0" />
      <p
        role="status"
        className="relative mb-10 max-w-60 animate-pop rounded-2xl border-2 border-border bg-surface px-4 py-3 text-left text-base font-extrabold text-text"
        style={{ animationDelay: "200ms" }}
      >
        <span
          aria-hidden="true"
          className="absolute top-1/2 -left-[9px] size-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-border bg-surface"
        />
        <span className="sr-only">{MASCOT_NAME} : </span>
        {children}
      </p>
    </div>
  );
}

/**
 * La mascotte qui réagit à un moment (fin de leçon, record…). La phrase est
 * tirée une fois, à l'affichage.
 */
export function MascotMoment({
  moment,
  size,
}: {
  moment: Moment;
  size?: number;
}) {
  const t = useT();
  const [line] = useState(() => mascotLine(moment));
  return (
    <MascotSays mood={line.mood} size={size}>
      {t(line.text)}
    </MascotSays>
  );
}
