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

/** Cœur centré en (cx, cy). */
function heart(cx: number, cy: number, s: number): string {
  const p = (x: number, y: number) =>
    `${(cx + x * s).toFixed(1)} ${(cy + y * s).toFixed(1)}`;
  return `M${p(0, 0.9)} C${p(-1.5, 0.1)} ${p(-0.9, -1.05)} ${p(0, -0.35)} C${p(0.9, -1.05)} ${p(1.5, 0.1)} ${p(0, 0.9)} Z`;
}

/** Point sur la courbe du cou (de (x0, y0) à (x1, y0), creux en yc). */
function neckPoint(
  t: number,
  x0 = 30,
  x1 = 90,
  y0 = 97,
  yc = 116,
): [number, number] {
  const u = 1 - t;
  const cx = (x0 + x1) / 2;
  return [
    u * u * x0 + 2 * u * t * cx + t * t * x1,
    u * u * y0 + 2 * u * t * yc + t * t * y0,
  ];
}

/** Perles (ou boules) le long du cou, couleurs en boucle. */
function beads(count: number, colors: readonly string[], r: number) {
  return Array.from({ length: count }, (_, i) => {
    const [x, y] = neckPoint(i / (count - 1));
    return (
      <circle
        key={i}
        cx={x}
        cy={y}
        r={r}
        fill={colors[i % colors.length]}
        stroke={INK}
        strokeWidth={2}
      />
    );
  });
}

/** Flocon à six branches. */
function snowflake(cx: number, cy: number, r: number) {
  const d = [0, 60, 120]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      const dx = r * Math.cos(a);
      const dy = r * Math.sin(a);
      return `M${(cx - dx).toFixed(1)} ${(cy - dy).toFixed(1)} L${(cx + dx).toFixed(1)} ${(cy + dy).toFixed(1)}`;
    })
    .join(" ");
  return (
    <path d={d} stroke="#1590cc" strokeWidth={2.2} strokeLinecap="round" />
  );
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

  cap: (
    <g>
      <path d="M30 25 Q30 -2 60 -2 Q90 -2 90 25 Z" fill="#1cb0f6" {...line} />
      <path
        d="M60 -2 L60 24 M44 1 Q40 12 40 24 M76 1 Q80 12 80 24"
        stroke="#1590cc"
        strokeWidth={2.5}
        fill="none"
      />
      <circle cx={60} cy={-3} r={4} fill="#1590cc" {...line} />
      <path
        d="M80 20 Q102 14 116 24 Q104 32 82 29 Z"
        fill="#1590cc"
        {...line}
      />
    </g>
  ),
  bandana: (
    <g>
      <path d="M95 26 L112 16 L110 32 Z" fill="#ff4b4b" {...line} />
      <path d="M95 30 L110 40 L100 44 Z" fill="#ff4b4b" {...line} />
      <path
        d="M23 21 Q60 12 97 21 L97 34 Q60 25 23 34 Z"
        fill="#ff4b4b"
        {...line}
      />
      <path
        d="M36 25 L40 24 M56 21 L60 21 M76 22 L80 23 M46 29 L50 28 M66 27 L70 27"
        stroke="#fff"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
    </g>
  ),
  pilot: (
    <g>
      <path d="M22 24 L22 50 Q28 56 34 48 L34 24 Z" fill="#7a4520" {...line} />
      <path d="M98 24 L98 50 Q92 56 86 48 L86 24 Z" fill="#7a4520" {...line} />
      <path d="M25 30 Q25 -6 60 -6 Q95 -6 95 30 Z" fill="#9a5b2c" {...line} />
      <path d="M60 -6 L60 28" stroke="#7a4520" strokeWidth={2.5} />
      <path
        d="M26 12 L94 12"
        stroke={INK}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx={47} cy={12} r={9} fill="#9fe3ff" {...line} />
      <circle cx={73} cy={12} r={9} fill="#9fe3ff" {...line} />
      <path
        d="M42 9 Q45 5 49 6 M68 9 Q71 5 75 6"
        stroke="#fff"
        strokeWidth={2.5}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  ),
  viking: (
    <g>
      <path d="M32 16 Q12 10 8 -14 Q22 0 38 4 Z" fill="#f4ead2" {...line} />
      <path d="M88 16 Q108 10 112 -14 Q98 0 82 4 Z" fill="#f4ead2" {...line} />
      <path d="M29 26 Q29 -8 60 -8 Q91 -8 91 26 Z" fill="#9aa5b8" {...line} />
      <path d="M60 -8 L60 18" stroke="#c08a2e" strokeWidth={6} />
      <path d="M60 -8 L60 18" stroke={INK} strokeWidth={1.5} opacity={0.4} />
      <rect
        x={26}
        y={17}
        width={68}
        height={10}
        rx={4}
        fill="#c08a2e"
        {...line}
      />
      {[36, 48, 72, 84].map((x) => (
        <circle key={x} cx={x} cy={22} r={2} fill="#ffe08a" />
      ))}
      <path
        d="M38 4 Q44 -2 52 -4"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.5}
        fill="none"
      />
    </g>
  ),
  wizard: (
    <g>
      <path
        d="M36 24 Q48 -4 54 -24 Q58 -40 76 -38 Q64 -28 66 -6 Q70 10 86 24 Z"
        fill="#7c5cff"
        {...line}
      />
      <ellipse cx={60} cy={24} rx={44} ry={7} fill="#5b3cc4" {...line} />
      <path
        d="M40 16 Q60 22 82 16"
        stroke="#ffd23f"
        strokeWidth={4}
        fill="none"
      />
      <path d={star(58, 0, 6)} fill="#ffd23f" />
      <path d={star(66, -20, 4)} fill="#ffd23f" />
      <circle cx={48} cy={8} r={2} fill="#fff" />
      <circle cx={72} cy={4} r={1.6} fill="#fff" />
      <circle cx={76} cy={-38} r={4} fill="#ffd23f" {...line} />
    </g>
  ),
  tophat: (
    <g>
      <ellipse cx={60} cy={24} rx={40} ry={7} fill="#1d2230" {...line} />
      <rect
        x={40}
        y={-24}
        width={40}
        height={48}
        rx={3}
        fill="#2b2f3a"
        {...line}
      />
      <rect
        x={40}
        y={8}
        width={40}
        height={9}
        fill="#ffc21a"
        stroke={INK}
        strokeWidth={2.5}
      />
      <ellipse cx={60} cy={-24} rx={20} ry={4} fill="#3b4150" {...line} />
      <path
        d="M47 -16 L47 4"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.25}
      />
    </g>
  ),
  classCap: (
    <g>
      <path d="M30 25 Q30 -2 60 -2 Q90 -2 90 25 Z" fill="#58cc02" {...line} />
      <path
        d="M60 -2 L60 4 M44 1 Q40 12 40 24 M76 1 Q80 12 80 24"
        stroke="#46a302"
        strokeWidth={2.5}
        fill="none"
      />
      <circle cx={60} cy={-3} r={4} fill="#46a302" {...line} />
      <path d={star(60, 13, 8)} fill="#ffd23f" stroke={INK} strokeWidth={2} />
      <path
        d="M80 20 Q102 14 116 24 Q104 32 82 29 Z"
        fill="#46a302"
        {...line}
      />
    </g>
  ),
  kufi: (
    <g>
      <path d="M31 25 Q31 0 60 0 Q89 0 89 25 Z" fill="#f7f3e8" {...line} />
      <path
        d="M33 15 Q60 9 87 15"
        stroke="#1f9a59"
        strokeWidth={3}
        fill="none"
      />
      <path
        d="M32 21 Q60 15 88 21"
        stroke="#ffc21a"
        strokeWidth={2.5}
        fill="none"
      />
      {[42, 51, 60, 69, 78].map((x) => (
        <path
          key={x}
          d={`M${String(x)} 4 l3 3 l-3 3 l-3 -3 Z`}
          fill="#1f9a59"
        />
      ))}
      <path d="M31 25 Q31 0 60 0 Q89 0 89 25" fill="none" {...line} />
    </g>
  ),
  chechia: (
    <g>
      <path d="M38 25 L43 -8 L77 -8 L82 25 Z" fill="#d7263d" {...line} />
      <path d="M40 17 L80 17" stroke="#ffc21a" strokeWidth={4} />
      <ellipse cx={60} cy={-8} rx={17} ry={4} fill="#b51d31" {...line} />
      <path
        d="M60 -10 Q76 -12 82 4"
        stroke={INK}
        strokeWidth={2.5}
        fill="none"
      />
      <path d="M79 2 L76 18 L88 16 Z" fill="#1d2230" {...line} />
    </g>
  ),
  goldKufi: (
    <g>
      <path d="M31 25 L33 -2 Q60 -10 87 -2 L89 25 Z" fill="#23439c" {...line} />
      <path
        d="M33 5 Q60 -3 87 5 M32 17 Q60 10 88 17"
        stroke="#ffc21a"
        strokeWidth={3}
        fill="none"
      />
      {[42, 54, 66, 78].map((x) => (
        <path
          key={x}
          d={`M${String(x)} 11 l4 -4 l4 4 l-4 4 Z`}
          fill="#ffc21a"
        />
      ))}
      <path d="M31 25 L33 -2 Q60 -10 87 -2 L89 25" fill="none" {...line} />
    </g>
  ),
  turban: (
    <g>
      <path d="M25 27 Q20 -6 60 -10 Q100 -6 95 27 Z" fill="#ffffff" {...line} />
      <path
        d="M27 18 Q60 2 93 12 M29 6 Q62 -8 91 22 M40 -4 Q70 6 92 2"
        stroke="#c9ced8"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={60} cy={10} r={4} fill="#1f9a59" {...line} />
      <path d="M25 27 Q20 -6 60 -10 Q100 -6 95 27" fill="none" {...line} />
    </g>
  ),
  bunny: (
    <g>
      <path d="M44 24 Q28 -32 40 -38 Q54 -34 52 22 Z" fill="#fff" {...line} />
      <path d="M45 12 Q36 -24 41 -29 Q48 -24 48 12 Z" fill="#ffb3d1" />
      <path d="M68 22 Q72 -34 88 -32 Q96 -22 78 24 Z" fill="#fff" {...line} />
      <path d="M72 12 Q77 -22 85 -24 Q89 -16 77 14 Z" fill="#ffb3d1" />
      <path
        d="M34 25 Q60 13 86 25"
        stroke="#ff5fa2"
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  ),
  santa: (
    <g>
      <path
        d="M30 22 Q32 -14 62 -14 Q94 -12 108 26 L96 30 Q88 8 86 22 Z"
        fill="#e53935"
        {...line}
      />
      <rect x={23} y={15} width={74} height={14} rx={7} fill="#fff" {...line} />
      <circle cx={104} cy={32} r={7} fill="#fff" {...line} />
      <path
        d="M44 -4 Q52 -10 62 -10"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.4}
        fill="none"
      />
    </g>
  ),
  sparkleHat: (
    <g>
      <path
        d="M60 -20 L52 -32 M60 -20 L60 -36 M60 -20 L68 -32 M60 -20 L46 -24 M60 -20 L74 -24"
        stroke="#ff5fa2"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path d="M40 25 L80 25 L60 -20 Z" fill="#ffc21a" {...line} />
      {[
        [56, 0],
        [64, 12],
        [52, 16],
        [62, -8],
        [70, 20],
      ].map(([x, y]) => (
        <path
          key={`${String(x)}-${String(y)}`}
          d={star(x ?? 0, y ?? 0, 3.5)}
          fill="#fff"
        />
      ))}
      <path
        d="M40 25 Q60 31 80 25"
        stroke="#7c5cff"
        strokeWidth={4}
        fill="none"
      />
    </g>
  ),
  monocle: (
    <g>
      <path
        d="M84 62 Q94 80 88 98"
        stroke="#c99a1a"
        strokeWidth={2}
        fill="none"
        strokeDasharray="3 2"
      />
      <circle
        cx={73}
        cy={54}
        r={13}
        fill="#bfe6ff"
        fillOpacity={0.3}
        stroke="#c99a1a"
        strokeWidth={4}
      />
      <circle
        cx={73}
        cy={54}
        r={13}
        fill="none"
        stroke={INK}
        strokeWidth={1.5}
      />
      <path
        d="M66 48 Q69 45 73 45"
        stroke="#fff"
        strokeWidth={2.5}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  ),
  goggles: (
    <g>
      <path
        d="M20 54 L100 54"
        stroke="#1d2230"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <rect
        x={29}
        y={40}
        width={62}
        height={28}
        rx={14}
        fill="#ff9f1c"
        {...line}
      />
      <rect x={33} y={44} width={54} height={20} rx={10} fill="#ffb84d" />
      <path d="M54 68 Q60 60 66 68 Z" fill="#1d2230" />
      <path
        d="M38 50 Q48 46 58 49"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.8}
        fill="none"
      />
    </g>
  ),
  hearts: (
    <g>
      <path
        d="M33 52 L24 48 M87 52 L96 48"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path d={heart(46, 55, 13)} fill="#ff5fa2" fillOpacity={0.55} {...line} />
      <path d={heart(74, 55, 13)} fill="#ff5fa2" fillOpacity={0.55} {...line} />
      <path d="M57 52 Q60 49 63 52" fill="none" stroke={INK} strokeWidth={3} />
    </g>
  ),
  visor: (
    <g>
      <circle cx={27} cy={55} r={5} fill="#3b4150" {...line} />
      <circle cx={93} cy={55} r={5} fill="#3b4150" {...line} />
      <path
        d="M27 46 Q60 38 93 46 L89 64 Q60 70 31 64 Z"
        fill="#00c2ff"
        fillOpacity={0.6}
        {...line}
      />
      <path
        d="M35 50 Q60 44 85 50"
        stroke="#fff"
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.85}
        fill="none"
      />
    </g>
  ),
  teacher: (
    <g>
      <path
        d="M35 56 Q24 82 36 100 M85 56 Q96 82 84 100"
        stroke="#7a1fa2"
        strokeWidth={1.5}
        fill="none"
      />
      <path
        d="M35 54 L59 54 Q59 67 47 67 Q35 67 35 54 Z"
        fill="#bfe6ff"
        fillOpacity={0.35}
        stroke="#7a1fa2"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M61 54 L85 54 Q85 67 73 67 Q61 67 61 54 Z"
        fill="#bfe6ff"
        fillOpacity={0.35}
        stroke="#7a1fa2"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M59 55 Q60 52 61 55"
        stroke="#7a1fa2"
        strokeWidth={3}
        fill="none"
      />
    </g>
  ),
  snowflakes: (
    <g>
      <path
        d="M34 51 L24 47 M86 51 L96 47"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle
        cx={47}
        cy={54}
        r={13}
        fill="#e6f6ff"
        fillOpacity={0.6}
        stroke="#1cb0f6"
        strokeWidth={3.5}
      />
      <circle
        cx={73}
        cy={54}
        r={13}
        fill="#e6f6ff"
        fillOpacity={0.6}
        stroke="#1cb0f6"
        strokeWidth={3.5}
      />
      {snowflake(47, 54, 8)}
      {snowflake(73, 54, 8)}
      <path
        d="M58 50 Q60 46 62 50"
        stroke="#1cb0f6"
        strokeWidth={3}
        fill="none"
      />
    </g>
  ),
  party2: (
    <g>
      <path
        d="M31 50 L22 46 M89 50 L98 46"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <rect
        x={31}
        y={43}
        width={27}
        height={22}
        rx={9}
        fill="#7c5cff"
        fillOpacity={0.6}
        stroke="#ffc21a"
        strokeWidth={4}
      />
      <rect
        x={62}
        y={43}
        width={27}
        height={22}
        rx={9}
        fill="#7c5cff"
        fillOpacity={0.6}
        stroke="#ffc21a"
        strokeWidth={4}
      />
      <path d="M58 50 L62 50" stroke="#ffc21a" strokeWidth={4} />
      <path d={star(31, 42, 6)} fill="#ff5fa2" stroke={INK} strokeWidth={1.5} />
      <path d={star(89, 42, 6)} fill="#1cb0f6" stroke={INK} strokeWidth={1.5} />
      <path
        d="M36 49 L43 49 M67 49 L74 49"
        stroke="#fff"
        strokeWidth={2.5}
        strokeLinecap="round"
        opacity={0.8}
      />
    </g>
  ),
  tie: (
    <g>
      <path
        d="M56 104 L64 104 L70 120 L60 128 L50 120 Z"
        fill="#2563eb"
        {...line}
      />
      <path
        d="M53 110 L66 106 M51 118 L69 112"
        stroke="#ffc21a"
        strokeWidth={2.5}
      />
      <path d="M53 96 L67 96 L64 105 L56 105 Z" fill="#1d4ed8" {...line} />
    </g>
  ),
  pearls: <g>{beads(13, ["#fffaf0"], 3.6)}</g>,
  cape: (
    <g>
      <path d="M27 95 Q11 110 6 128 L30 122 Z" fill="#e53935" {...line} />
      <path d="M93 95 Q109 110 114 128 L90 122 Z" fill="#e53935" {...line} />
      <path
        d="M27 96 Q60 107 93 96"
        stroke="#b71c1c"
        strokeWidth={6}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={33} cy={99} r={5} fill="#ffc21a" {...line} />
      <circle cx={87} cy={99} r={5} fill="#ffc21a" {...line} />
    </g>
  ),
  trophy: (
    <g>
      <path
        d="M42 92 L54 114 L66 114 L78 92 L68 92 L60 106 L52 92 Z"
        fill="#ff4b4b"
        {...line}
      />
      <path d="M47 92 L57 112 M73 92 L63 112" stroke="#fff" strokeWidth={2.5} />
      <path
        d="M46 122 Q44 110 52 106 M74 122 Q76 110 68 106"
        stroke="#2fbf71"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={60} cy={118} r={12} fill="#ffc21a" {...line} />
      <circle
        cx={60}
        cy={118}
        r={8}
        fill="none"
        stroke="#e0a800"
        strokeWidth={2}
      />
      <path d={star(60, 118, 6)} fill="#fff4c2" />
    </g>
  ),
  chain: (
    <g>
      {Array.from({ length: 9 }, (_, i) => {
        const [x, y] = neckPoint(i / 8, 30, 90, 96, 112);
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx={i % 2 ? 3.2 : 4.6}
            ry={i % 2 ? 4.6 : 3.2}
            fill="none"
            stroke="#e0a800"
            strokeWidth={2.6}
          />
        );
      })}
      <rect
        x={52}
        y={108}
        width={16}
        height={15}
        rx={4}
        fill="#ffc21a"
        {...line}
      />
      <rect x={55} y={110} width={10} height={8} rx={2} fill="#ffe08a" />
    </g>
  ),
  whistle: (
    <g>
      <path
        d="M33 96 Q46 110 56 116 M87 96 Q74 110 64 116"
        stroke="#58cc02"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M50 114 L70 114 Q78 114 78 121 Q78 128 70 128 Q62 128 60 122 L50 122 Z"
        fill="#c0c7d4"
        {...line}
      />
      <circle cx={70} cy={121} r={2.6} fill={INK} />
      <path
        d="M53 117 L60 117"
        stroke="#fff"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.7}
      />
    </g>
  ),
  misbaha: (
    <g>
      {beads(13, ["#8b5a2b", "#a0522d"], 3.4)}
      <circle
        cx={60}
        cy={121}
        r={4}
        fill="#1f9a59"
        stroke={INK}
        strokeWidth={2}
      />
      <path d="M57 124 L54 134 L66 134 L63 124 Z" fill="#1f9a59" {...line} />
    </g>
  ),
  boubou: (
    <g>
      <path
        d="M22 95 Q60 108 98 95 L98 110 Q60 124 22 110 Z"
        fill="#e9f2ff"
        {...line}
      />
      <path
        d="M42 104 L60 121 L78 104"
        stroke="#ffc21a"
        strokeWidth={3.5}
        fill="none"
        strokeLinejoin="round"
      />
      <path
        d="M48 104 L60 115 L72 104"
        stroke="#23439c"
        strokeWidth={2}
        fill="none"
      />
      {[30, 90].map((x) => (
        <circle key={x} cx={x} cy={104} r={2.5} fill="#ffc21a" />
      ))}
    </g>
  ),
  festive: (
    <g>
      {beads(11, ["#ff4b4b", "#ffc21a", "#1cb0f6", "#58cc02"], 3.6)}
      <path d="M60 112 L68 120 L60 130 L52 120 Z" fill="#ffc21a" {...line} />
      <circle cx={60} cy={120} r={2.5} fill="#ff4b4b" />
    </g>
  ),
  garland: (
    <g>
      <path
        d="M22 97 Q60 120 98 97"
        stroke="#1f9a59"
        strokeWidth={8}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M22 97 Q60 120 98 97"
        stroke="#58cc02"
        strokeWidth={3}
        fill="none"
        strokeDasharray="2 3"
      />
      {[0.15, 0.38, 0.62, 0.85].map((t, i) => {
        const [x, y] = neckPoint(t, 22, 98, 97, 120);
        const color = ["#ff4b4b", "#ffc21a", "#1cb0f6", "#ff5fa2"][i];
        return (
          <g key={t}>
            <rect x={x - 2.5} y={y + 2} width={5} height={3} fill="#9aa5b8" />
            <ellipse
              cx={x}
              cy={y + 9}
              rx={4}
              ry={5}
              fill={color}
              stroke={INK}
              strokeWidth={2}
            />
          </g>
        );
      })}
    </g>
  ),
};

/** Un accessoire de Clac. */
export function OutfitPiece({ id }: { id: ItemId }) {
  return DRAWINGS[id];
}
