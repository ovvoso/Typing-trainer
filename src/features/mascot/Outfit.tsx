import type { ReactNode } from "react";
import type { ItemId } from "./outfit";

/**
 * Accessoires de Clac, dessinés dans le repère de la mascotte (120 × 132 :
 * face de la touche de x 25 à 95, y 20 à 102 ; yeux en (47, 54) et
 * (73, 54)). Couleurs franches et contour sombre, comme Clac.
 */

const INK = "#2b1d00";
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" } as const;

/** Étoile à cinq branches centrée en (cx, cy). */
function star(cx: number, cy: number, r: number, inner = 0.45): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push(
      `${(cx + radius * Math.cos(angle)).toFixed(1)} ${(cy + radius * Math.sin(angle)).toFixed(1)}`,
    );
  }
  return `M${points.join(" L")} Z`;
}

const DRAWINGS: Readonly<Record<ItemId, ReactNode>> = {
  party: (
    <g>
      <path d="M38 25 L82 25 L64 -16 Z" fill="#7c5cff" {...line} />
      <path d="M45 10 L71 10 M51 -3 L67 -3" stroke="#ffd23f" strokeWidth={5} />
      <path d="M38 25 L82 25 L64 -16 Z" fill="none" {...line} />
      <circle cx={64} cy={-18} r={6} fill="#ff5fa2" {...line} />
    </g>
  ),
  grad: (
    <g>
      <path d="M38 10 L38 25 Q60 31 82 25 L82 10 Z" fill="#2b2f3a" {...line} />
      <path d="M60 -8 L102 5 L60 18 L18 5 Z" fill="#3b4150" {...line} />
      <path
        d="M60 5 L96 8 L96 26"
        fill="none"
        stroke="#ffc21a"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <rect
        x={92}
        y={24}
        width={8}
        height={10}
        rx={2}
        fill="#ffc21a"
        {...line}
      />
      <circle cx={60} cy={5} r={3} fill="#ffc21a" />
    </g>
  ),
  crown: (
    <g>
      <path
        d="M33 26 L28 0 L45 12 L60 -6 L75 12 L92 0 L87 26 Z"
        fill="#ffcc00"
        {...line}
      />
      <path d="M33 20 L87 20" stroke="#e0a800" strokeWidth={3} />
      <circle
        cx={60}
        cy={10}
        r={4}
        fill="#ff4b4b"
        stroke={INK}
        strokeWidth={2}
      />
      <circle
        cx={42}
        cy={17}
        r={3}
        fill="#1cb0f6"
        stroke={INK}
        strokeWidth={2}
      />
      <circle
        cx={78}
        cy={17}
        r={3}
        fill="#58cc02"
        stroke={INK}
        strokeWidth={2}
      />
    </g>
  ),
  beanie: (
    <g>
      <path d="M27 24 Q27 -4 60 -4 Q93 -4 93 24 Z" fill="#2fbf71" {...line} />
      <path
        d="M44 -1 L44 22 M60 -4 L60 22 M76 -1 L76 22"
        stroke="#1f9a59"
        strokeWidth={3}
      />
      <rect
        x={23}
        y={16}
        width={74}
        height={13}
        rx={6}
        fill="#1f9a59"
        {...line}
      />
      <circle cx={60} cy={-8} r={7} fill="#fff" {...line} />
    </g>
  ),
  headphones: (
    <g>
      <path
        d="M18 46 Q16 -2 60 -2 Q104 -2 102 46"
        fill="none"
        stroke={INK}
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d="M18 46 Q16 -2 60 -2 Q104 -2 102 46"
        fill="none"
        stroke="#3b4150"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <rect
        x={6}
        y={38}
        width={18}
        height={30}
        rx={8}
        fill="#ff4b4b"
        {...line}
      />
      <rect
        x={96}
        y={38}
        width={18}
        height={30}
        rx={8}
        fill="#ff4b4b"
        {...line}
      />
      <rect
        x={10}
        y={44}
        width={5}
        height={18}
        rx={2.5}
        fill="#fff"
        opacity={0.5}
      />
    </g>
  ),
  straw: (
    <g>
      <ellipse cx={60} cy={22} rx={48} ry={9} fill="#f2c46d" {...line} />
      <path d="M35 22 Q35 -2 60 -2 Q85 -2 85 22 Z" fill="#f7d58c" {...line} />
      <path d="M36 12 L84 12 L85 20 L35 20 Z" fill="#e2574c" />
      <path d="M35 22 Q35 -2 60 -2 Q85 -2 85 22" fill="none" {...line} />
    </g>
  ),
  round: (
    <g fill="none" stroke={INK} strokeWidth={3}>
      <circle cx={47} cy={54} r={13} fill="#bfe6ff" fillOpacity={0.25} />
      <circle cx={73} cy={54} r={13} fill="#bfe6ff" fillOpacity={0.25} />
      <path d="M58 50 Q60 46 62 50" />
      <path d="M34 51 L24 47 M86 51 L96 47" strokeLinecap="round" />
    </g>
  ),
  sun: (
    <g>
      <path
        d="M31 46 L89 46"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <rect
        x={31}
        y={44}
        width={27}
        height={21}
        rx={8}
        fill="#1d2230"
        {...line}
      />
      <rect
        x={62}
        y={44}
        width={27}
        height={21}
        rx={8}
        fill="#1d2230"
        {...line}
      />
      <path
        d="M36 50 L44 50 M67 50 L75 50"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.7}
      />
      <path
        d="M31 48 L22 45 M89 48 L98 45"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  ),
  stars: (
    <g>
      <path d={star(46, 54, 17)} fill="#ff5fa2" fillOpacity={0.35} {...line} />
      <path d={star(74, 54, 17)} fill="#ff5fa2" fillOpacity={0.35} {...line} />
      <path d="M57 52 Q60 49 63 52" fill="none" stroke={INK} strokeWidth={3} />
    </g>
  ),
  bow: (
    <g>
      <path d="M60 106 L45 97 L45 115 Z" fill="#ff4b4b" {...line} />
      <path d="M60 106 L75 97 L75 115 Z" fill="#ff4b4b" {...line} />
      <circle cx={60} cy={106} r={5} fill="#d92f2f" {...line} />
    </g>
  ),
  medal: (
    <g>
      <path
        d="M46 94 L56 112 L64 112 L74 94 L66 94 L60 105 L54 94 Z"
        fill="#1cb0f6"
        {...line}
      />
      <circle cx={60} cy={116} r={9} fill="#ffc21a" {...line} />
      <path d={star(60, 116, 5)} fill="#fff4c2" />
    </g>
  ),
  scarf: (
    <g>
      <path
        d="M22 96 Q60 110 98 96 L98 108 Q60 122 22 108 Z"
        fill="#1cb0f6"
        {...line}
      />
      <path d="M78 110 L92 106 L96 128 L84 130 Z" fill="#1cb0f6" {...line} />
      <path
        d="M40 103 L40 114 M60 106 L60 117 M80 103 L80 113"
        stroke="#fff"
        strokeWidth={3}
      />
      <path d="M84 124 L96 122" stroke="#fff" strokeWidth={3} />
    </g>
  ),
  wax: (
    <g>
      <path d="M24 96 Q60 108 96 96 L60 128 Z" fill="#ff8a00" {...line} />
      <circle cx={46} cy={104} r={4} fill="#1f6f4a" />
      <circle cx={74} cy={104} r={4} fill="#1f6f4a" />
      <circle cx={60} cy={113} r={4} fill="#1f6f4a" />
      <circle cx={46} cy={104} r={1.8} fill="#ffd23f" />
      <circle cx={74} cy={104} r={1.8} fill="#ffd23f" />
      <circle cx={60} cy={113} r={1.8} fill="#ffd23f" />
      <path
        d="M36 99 L42 100 M78 100 L84 99 M56 104 L64 104 M60 121 L60 124"
        stroke="#7a1fa2"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <path d="M24 96 Q60 108 96 96 L60 128 Z" fill="none" {...line} />
    </g>
  ),
};

/** Un accessoire de Clac. */
export function OutfitPiece({ id }: { id: ItemId }) {
  return DRAWINGS[id];
}
