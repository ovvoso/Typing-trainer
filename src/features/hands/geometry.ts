/**
 * Géométrie du clavier dessiné et des mains posées dessus : position de
 * chaque touche, touche de repos de chaque doigt, et position d'un doigt
 * (articulation, angle, longueur) quand il vise une touche.
 */

import type { Finger, KeyDef, Layout } from "../keyboard/layout";

/** Largeur d'une touche et de son espacement, en unités SVG. */
export const UNIT = 46;
export const KEY = 42;
/** Hauteur réservée aux mains, sous le clavier. */
export const HANDS_HEIGHT = 128;

export interface KeyBox {
  key: KeyDef;
  x: number;
  y: number;
  width: number;
  /** Centre de la touche. */
  cx: number;
  cy: number;
}

export interface Board {
  keys: KeyBox[];
  byChar: Map<string, KeyBox>;
  space: KeyBox;
  width: number;
  /** Bas du clavier (barre d'espace comprise). */
  bottom: number;
}

const boards = new WeakMap<Layout, Board>();

/** Touches du clavier, rangée par rangée (décalées comme un vrai clavier). */
export function boardFor(layout: Layout): Board {
  const cached = boards.get(layout);
  if (cached) return cached;
  const keys: KeyBox[] = [];
  const byChar = new Map<string, KeyBox>();
  let width = 0;
  layout.rows.forEach((row, r) => {
    const offset = layout.offsets?.[r] ?? r * 0.5;
    row.forEach((key, c) => {
      const x = (c + offset) * UNIT;
      const y = r * UNIT;
      const box = { key, x, y, width: KEY, cx: x + KEY / 2, cy: y + KEY / 2 };
      keys.push(box);
      byChar.set(key.base, box);
      width = Math.max(width, x + KEY);
    });
  });
  const spaceY = layout.rows.length * UNIT;
  const spaceX = 3.5 * UNIT;
  const spaceWidth = 6 * UNIT - (UNIT - KEY);
  const space: KeyBox = {
    key: layout.space,
    x: spaceX,
    y: spaceY,
    width: spaceWidth,
    cx: spaceX + spaceWidth / 2,
    cy: spaceY + KEY / 2,
  };
  byChar.set(" ", space);
  const board = { keys, byChar, space, width, bottom: spaceY + KEY };
  boards.set(layout, board);
  return board;
}

export const FINGERS: readonly Finger[] = [
  "left-pinky",
  "left-ring",
  "left-middle",
  "left-index",
  "right-index",
  "right-middle",
  "right-ring",
  "right-pinky",
];

/**
 * Touche de repos de chaque doigt : la première de la rangée du milieu
 * qu'il tape (q, s, d, f…), sauf l'index droit qui se pose sur la plus à
 * droite des siennes (j, avec son repère).
 */
export function homeKeys(layout: Layout): Map<Finger, KeyDef> {
  const home = layout.rows[2] ?? [];
  const out = new Map<Finger, KeyDef>();
  for (const key of home) {
    if (key.finger === "right-index" || !out.has(key.finger)) {
      out.set(key.finger, key);
    }
  }
  return out;
}

/** Doigts d'une main, de l'auriculaire à l'index. */
export type FingerName = "pinky" | "ring" | "middle" | "index";
const NAMES: readonly FingerName[] = ["pinky", "ring", "middle", "index"];

/** Mains d'homme (plus larges) ou de femme (plus fines). */
export type HandType = "homme" | "femme";

interface Build {
  /** Largeur de chaque doigt (vu de dessus). */
  widths: Readonly<Record<FingerName | "thumb", number>>;
  /**
   * Articulation de chaque doigt (jointure du dos de la main) par rapport
   * à sa touche de repos : `x` vers le centre du clavier, `y` vers le bas.
   */
  knuckles: Readonly<Record<FingerName, readonly [number, number]>>;
  /** Marge du bord extérieur de la main (côté auriculaire). */
  edge: number;
  /** Largeur du poignet par rapport à la paume. */
  wrist: number;
  /** Hauteur du bout arrondi (ongle) par rapport à la largeur du doigt. */
  tip: number;
}

export const BUILDS: Readonly<Record<HandType, Build>> = {
  homme: {
    widths: { pinky: 22, ring: 25, middle: 26, index: 26, thumb: 28 },
    knuckles: {
      pinky: [16, 70],
      ring: [6, 82],
      middle: [-3, 86],
      index: [-11, 82],
    },
    edge: 3,
    wrist: 0.84,
    tip: 0.95,
  },
  femme: {
    widths: { pinky: 18, ring: 20.5, middle: 21.5, index: 21, thumb: 24 },
    knuckles: {
      pinky: [18, 76],
      ring: [7, 88],
      middle: [-3, 92],
      index: [-12, 88],
    },
    edge: 1.5,
    wrist: 0.76,
    tip: 1.25,
  },
};

/** Longueur de la dernière phalange (avec l'ongle), qui ne s'étire pas. */
export const TIP = 26;

export interface FingerPose {
  finger: Finger;
  name: FingerName | "thumb";
  /** Articulation (fixe, avec la main). */
  x: number;
  y: number;
  /** Angle en degrés (0 : vers le haut, sens horaire). */
  angle: number;
  /** Longueur jusqu'au centre du bout du doigt. */
  length: number;
  /** Longueur au repos (le dessin est fait pour elle). */
  rest: number;
  width: number;
  /** Hauteur relative du bout arrondi. */
  tip: number;
}

export interface HandPose {
  side: "left" | "right";
  fingers: FingerPose[];
  thumb: FingerPose;
  /** Contour du dos de la main jusqu'au poignet. */
  back: string;
  /** Ombre (aplat plus foncé) le long du bord extérieur. */
  shade: { cx: number; cy: number; rx: number; ry: number };
  /** Poignet : centre, demi-largeur et hauteur du haut de la manche. */
  wrist: { cx: number; half: number; y: number };
}

function aim(
  from: readonly [number, number],
  target: { cx: number; cy: number },
): { angle: number; length: number } {
  const dx = target.cx - from[0];
  const dy = target.cy - from[1];
  return {
    angle: (Math.atan2(dx, -dy) * 180) / Math.PI,
    length: Math.hypot(dx, dy),
  };
}

const r = (n: number) => Math.round(n * 10) / 10;
const P = (x: number, y: number) => `${String(r(x))} ${String(r(y))}`;

/** Courbe sans cassure passant par les points (Catmull-Rom). */
function smooth(points: readonly (readonly [number, number])[]): string {
  const out: string[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    if (!p0 || !p1 || !p2 || !p3) continue;
    out.push(
      `C ${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(p2[0], p2[1])}`,
    );
  }
  return out.join(" ");
}

/**
 * Les deux mains posées sur la rangée de repos, pouces sur l'espace.
 * `reach` : un doigt quitte sa touche pour en viser une autre.
 */
export function handsPose(
  layout: Layout,
  type: HandType,
  reach?: { finger: Finger; char: string },
): HandPose[] {
  const board = boardFor(layout);
  const home = homeKeys(layout);
  const build = BUILDS[type];
  const hands: HandPose[] = [];
  for (const side of ["left", "right"] as const) {
    // Vers le centre du clavier : +1 pour la main gauche.
    const inward = side === "left" ? 1 : -1;
    const outer = -inward;
    const fingers: FingerPose[] = [];
    const bases = new Map<FingerName, readonly [number, number]>();
    for (const name of NAMES) {
      const finger = `${side}-${name}` as Finger;
      const key = home.get(finger);
      const box = key ? board.byChar.get(key.base) : undefined;
      if (!box) continue;
      const [ox, oy] = build.knuckles[name];
      const base = [box.cx + inward * ox, box.cy + oy] as const;
      bases.set(name, base);
      const target =
        reach?.finger === finger ? (board.byChar.get(reach.char) ?? box) : box;
      fingers.push({
        finger,
        name,
        x: base[0],
        y: base[1],
        ...aim(base, target),
        rest: aim(base, box).length,
        width: build.widths[name],
        tip: build.tip,
      });
    }
    const pinky = bases.get("pinky");
    const index = bases.get("index");
    const ring = bases.get("ring");
    const middle = bases.get("middle");
    if (!pinky || !index || !ring || !middle) continue;

    const pw = build.widths.pinky / 2;
    const iw = build.widths.index / 2;

    // Pouce : part du bas de la main, côté index, vers la barre d'espace.
    const thumbBase = [index[0] - outer * (iw + 1), index[1] + 30] as const;
    const thumbAim = aim(thumbBase, {
      cx: thumbBase[0] + inward * 40,
      cy: board.space.cy + 2,
    });
    const thumb: FingerPose = {
      finger: "thumb",
      name: "thumb",
      x: thumbBase[0],
      y: thumbBase[1],
      ...thumbAim,
      rest: thumbAim.length,
      width: build.widths.thumb,
      tip: build.tip,
    };

    // Dos de la main : bord extérieur, jointures, côté index, poignet.
    const outerX = pinky[0] + outer * (pw + build.edge);
    const innerX = index[0] - outer * (iw + 3);
    const palmHalf = Math.abs(outerX - innerX) / 2;
    const wrist = {
      cx: (outerX + innerX) / 2,
      half: palmHalf * build.wrist,
      y: middle[1] + 58,
    };
    const wo = wrist.cx + outer * wrist.half;
    const wi = wrist.cx - outer * wrist.half;
    const back = [
      `M ${P(wo, wrist.y + 6)}`,
      `C ${P(wo, wrist.y - 20)} ${P(outerX + outer * 2, pinky[1] + 40)} ${P(outerX, pinky[1] + 16)}`,
      `C ${P(outerX, pinky[1] + 4)} ${P(pinky[0] + outer * pw * 1.1, pinky[1] - 5)} ${P(pinky[0], pinky[1] - 7)}`,
      // Jointures : une ligne douce, plus haute au majeur.
      smooth([pinky, ring, middle, index].map(([x, y]) => [x, y - 8] as const)),
      `C ${P(index[0] - outer * iw, index[1] - 8)} ${P(innerX, index[1] - 2)} ${P(innerX, index[1] + 10)}`,
      `C ${P(innerX, thumbBase[1] + 4)} ${P(wi, wrist.y - 30)} ${P(wi, wrist.y + 6)}`,
      "Z",
    ].join(" ");

    hands.push({
      side,
      fingers,
      thumb,
      back,
      shade: {
        cx: outerX + inward * 2,
        cy: (pinky[1] + wrist.y) / 2 + 8,
        rx: 11,
        ry: (wrist.y - pinky[1]) / 1.6,
      },
      wrist,
    });
  }
  return hands;
}
