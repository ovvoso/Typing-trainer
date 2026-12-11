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
export const HANDS_HEIGHT = 150;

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

/** Largeur de chaque doigt (vu de dessus). */
export const WIDTHS: Readonly<Record<FingerName | "thumb", number>> = {
  pinky: 21,
  ring: 24.5,
  middle: 26,
  index: 25.5,
  thumb: 27,
};

/** Longueur de la dernière phalange (avec l'ongle), qui ne s'étire pas. */
export const TIP = 30;

/**
 * Articulation de chaque doigt (jointure du dos de la main) par rapport à
 * sa touche de repos : `x` vers le centre du clavier, `y` vers le bas.
 */
const KNUCKLES: Readonly<Record<FingerName, readonly [number, number]>> = {
  pinky: [12, 66],
  ring: [6, 77],
  middle: [0, 81],
  index: [-4, 77],
};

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
}

export interface HandPose {
  side: "left" | "right";
  fingers: FingerPose[];
  thumb: FingerPose;
  /** Contour du dos de la main et du poignet. */
  back: string;
  /** Jointures (reflets sur le dos de la main). */
  knuckles: { x: number; y: number; width: number }[];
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

/**
 * Les deux mains posées sur la rangée de repos, pouces sur l'espace.
 * `reach` : un doigt quitte sa touche pour en viser une autre.
 */
export function handsPose(
  layout: Layout,
  reach?: { finger: Finger; char: string },
): HandPose[] {
  const board = boardFor(layout);
  const home = homeKeys(layout);
  const hands: HandPose[] = [];
  for (const side of ["left", "right"] as const) {
    // Vers le centre du clavier : +1 pour la main gauche.
    const inward = side === "left" ? 1 : -1;
    const fingers: FingerPose[] = [];
    const bases = new Map<FingerName, readonly [number, number]>();
    for (const name of NAMES) {
      const finger = `${side}-${name}` as Finger;
      const key = home.get(finger);
      const box = key ? board.byChar.get(key.base) : undefined;
      if (!box) continue;
      const [ox, oy] = KNUCKLES[name];
      const base = [box.cx + inward * ox, box.cy + oy] as const;
      bases.set(name, base);
      const target =
        reach?.finger === finger ? (board.byChar.get(reach.char) ?? box) : box;
      const now = aim(base, target);
      fingers.push({
        finger,
        name,
        x: base[0],
        y: base[1],
        ...now,
        rest: aim(base, box).length,
        width: WIDTHS[name],
      });
    }
    const pinky = bases.get("pinky");
    const index = bases.get("index");
    const ring = bases.get("ring");
    const middle = bases.get("middle");
    if (!pinky || !index || !ring || !middle) continue;

    // Pouce : part du bas du dos de la main, côté index, vers l'espace.
    const thumbBase = [
      index[0] + inward * (WIDTHS.index / 2 + 2),
      index[1] + 50,
    ] as const;
    const thumbTarget = {
      cx: thumbBase[0] + inward * 44,
      cy: board.space.cy + 4,
    };
    const thumbAim = aim(thumbBase, thumbTarget);
    const thumb: FingerPose = {
      finger: "thumb",
      name: "thumb",
      x: thumbBase[0],
      y: thumbBase[1],
      ...thumbAim,
      rest: thumbAim.length,
      width: WIDTHS.thumb,
    };

    // Dos de la main : bord extérieur, jointures, creux du pouce, poignet.
    const outer = -inward;
    const wristY = middle[1] + 130;
    const pw = WIDTHS.pinky / 2;
    const iw = WIDTHS.index / 2;
    const P = (x: number, y: number) => `${String(r(x))} ${String(r(y))}`;
    const back = [
      `M ${P(pinky[0] + outer * (pw - 2), wristY)}`,
      // Bord extérieur : du poignet, il s'élargit puis remonte en pente
      // douce jusqu'à la jointure de l'auriculaire.
      `C ${P(pinky[0] + outer * (pw + 12), wristY - 60)} ${P(pinky[0] + outer * (pw + 12), pinky[1] + 52)} ${P(pinky[0] + outer * (pw + 6), pinky[1] + 24)}`,
      `C ${P(pinky[0] + outer * (pw + 2), pinky[1] + 8)} ${P(pinky[0] + outer * pw * 0.6, pinky[1] - 5)} ${P(pinky[0], pinky[1] - 6)}`,
      // Jointures : une bosse par doigt, un petit creux entre deux.
      `C ${P(pinky[0] - outer * pw * 0.8, pinky[1] - 6)} ${P((pinky[0] + ring[0]) / 2 + outer * 2, (pinky[1] + ring[1]) / 2 - 4)} ${P((pinky[0] + ring[0]) / 2, (pinky[1] + ring[1]) / 2 - 2)}`,
      `C ${P(ring[0] + outer * 8, ring[1] - 10)} ${P(ring[0] - outer * 8, ring[1] - 11)} ${P((ring[0] + middle[0]) / 2, (ring[1] + middle[1]) / 2 - 3)}`,
      `C ${P(middle[0] + outer * 8, middle[1] - 12)} ${P(middle[0] - outer * 8, middle[1] - 12)} ${P((middle[0] + index[0]) / 2, (middle[1] + index[1]) / 2 - 3)}`,
      `C ${P(index[0] + outer * 6, index[1] - 12)} ${P(index[0] - outer * iw, index[1] - 9)} ${P(index[0] - outer * (iw + 2), index[1] + 4)}`,
      // Côté index, jusqu'à la naissance du pouce.
      `C ${P(index[0] - outer * (iw + 4), index[1] + 18)} ${P(thumbBase[0] - outer * 2, thumbBase[1] - 22)} ${P(thumbBase[0] - outer * 6, thumbBase[1] - 4)}`,
      // Éminence du pouce, puis le poignet, plus étroit que la main.
      `C ${P(thumbBase[0] - outer * 14, thumbBase[1] + 24)} ${P(index[0] - outer * 2, wristY - 44)} ${P(index[0] + outer * 6, wristY)}`,
      "Z",
    ].join(" ");

    hands.push({
      side,
      fingers,
      thumb,
      back,
      knuckles: [pinky, ring, middle, index].map(([x, y], i) => ({
        x,
        y: y + 4,
        width: WIDTHS[NAMES[i] ?? "middle"],
      })),
    });
  }
  return hands;
}
