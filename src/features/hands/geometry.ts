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

/** Décalage de l'articulation de chaque doigt sous sa touche de repos. */
const KNUCKLES: Readonly<Record<string, readonly [number, number]>> = {
  pinky: [16, 78],
  ring: [8, 96],
  middle: [0, 104],
  index: [-8, 96],
};

export interface FingerPose {
  finger: Finger;
  /** Articulation (fixe, avec la paume). */
  x: number;
  y: number;
  /** Angle en degrés (0 : vers le haut) et longueur jusqu'au bout du doigt. */
  angle: number;
  length: number;
}

function pose(
  finger: Finger,
  knuckle: readonly [number, number],
  target: { cx: number; cy: number },
): FingerPose {
  const [x, y] = knuckle;
  const dx = target.cx - x;
  const dy = target.cy - y;
  return {
    finger,
    x,
    y,
    angle: (Math.atan2(dx, -dy) * 180) / Math.PI,
    length: Math.hypot(dx, dy),
  };
}

export interface HandsPose {
  fingers: FingerPose[];
  /** Paumes : rectangle arrondi sous les articulations de chaque main. */
  palms: { x: number; y: number; width: number; height: number }[];
}

/**
 * Doigts posés sur la rangée de repos, pouces sur l'espace. `reach` : un
 * doigt quitte sa touche pour en viser une autre (démonstration).
 */
export function handsPose(
  layout: Layout,
  reach?: { finger: Finger; char: string },
): HandsPose {
  const board = boardFor(layout);
  const home = homeKeys(layout);
  const fingers: FingerPose[] = [];
  const knuckles = new Map<Finger, readonly [number, number]>();
  for (const finger of FINGERS) {
    const key = home.get(finger);
    const box = key ? board.byChar.get(key.base) : undefined;
    if (!box) continue;
    const kind = finger.split("-")[1] ?? "middle";
    const [ox, oy] = KNUCKLES[kind] ?? [0, 100];
    const side = finger.startsWith("left") ? -1 : 1;
    const knuckle = [box.cx + side * ox, box.cy + oy] as const;
    knuckles.set(finger, knuckle);
    const target =
      reach?.finger === finger ? (board.byChar.get(reach.char) ?? box) : box;
    fingers.push(pose(finger, knuckle, target));
  }
  const palms: HandsPose["palms"] = [];
  for (const [from, to, thumbFinger] of [
    ["left-pinky", "left-index", "left-thumb"],
    ["right-index", "right-pinky", "right-thumb"],
  ] as const) {
    const a = knuckles.get(from);
    const b = knuckles.get(to);
    if (!a || !b) continue;
    const left = Math.min(a[0], b[0]) - 18;
    const right = Math.max(a[0], b[0]) + 18;
    const top = Math.min(a[1], b[1]) - 4;
    palms.push({ x: left, y: top, width: right - left, height: 78 });
    // Pouce : de l'intérieur de la paume vers la barre d'espace.
    const inner = from === "left-pinky" ? right - 10 : left + 10;
    const thumbTarget = {
      cx: board.space.cx + (thumbFinger === "left-thumb" ? -34 : 34),
      cy: board.space.cy,
    };
    fingers.push({
      ...pose("thumb", [inner, top + 40], thumbTarget),
    });
  }
  return { fingers, palms };
}
