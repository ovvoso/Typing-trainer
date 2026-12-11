import { memo, useMemo } from "react";
import { FINGER_COLORS } from "../keyboard/fingerColors";
import { useLayout } from "../keyboard/LayoutContext";
import { keyName, type Finger } from "../keyboard/layout";
import { boardFor, handsPose, homeKeys, KEY } from "./geometry";

interface Props {
  /** Touches mises en avant (à taper, repères…). */
  highlight?: ReadonlySet<string>;
  /** Colore chaque touche selon le doigt qui la tape. */
  zones?: boolean;
  /** Un doigt quitte sa touche de repos pour en viser une autre. */
  reach?: { finger: Finger; char: string } | null;
  /** Touche qui vient d'être tapée (le doigt s'enfonce, la touche s'éclaire). */
  pressed?: { char: string; count: number } | null;
  /** Montre les repères en relief des touches F et J. */
  bumps?: boolean;
  /** Nom accessible de l'illustration. */
  label: string;
}

const SKIN = "#b07850";
const SKIN_DARK = "#7a4e30";
const FINGER_WIDTH = 26;

/**
 * Clavier dessiné avec deux mains posées dessus, doigts sur la rangée de
 * repos. Les doigts bougent en douceur (transformations CSS seulement).
 */
export const KeyboardHands = memo(function KeyboardHands({
  highlight,
  zones = false,
  reach = null,
  pressed = null,
  bumps = false,
  label,
}: Props) {
  const layout = useLayout();
  const board = boardFor(layout);
  const hands = useMemo(
    () => handsPose(layout, reach ?? undefined),
    [layout, reach],
  );
  const anchors = useMemo(
    () => new Set([...homeKeys(layout).values()].map((k) => k.base)),
    [layout],
  );
  const indexHome = useMemo(() => {
    const home = homeKeys(layout);
    return new Set(
      [home.get("left-index"), home.get("right-index")].map((k) => k?.base),
    );
  }, [layout]);
  const pressedBox = pressed ? board.byChar.get(pressed.char) : undefined;
  const pressedFinger = pressedBox?.key.finger;
  const width = board.width + 8;
  const height = board.bottom + 90;

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      className="mx-auto w-full max-w-2xl overflow-visible select-none"
    >
      {[...board.keys, board.space].map((box) => {
        const lit = highlight?.has(box.key.base) === true;
        const zone = zones || anchors.has(box.key.base);
        const fill = zone
          ? `color-mix(in srgb, ${FINGER_COLORS[box.key.finger]} ${zones ? 38 : 22}%, var(--color-surface))`
          : "var(--color-surface)";
        const hit = pressedBox === box;
        return (
          <g key={box.key.id}>
            <rect
              x={box.x}
              y={box.y}
              width={box.width}
              height={KEY}
              rx={8}
              fill={fill}
              stroke={lit ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={lit ? 3 : 1.5}
              className={lit ? "hands-key-lit" : undefined}
            />
            {hit && (
              <rect
                key={`hit-${String(pressed?.count)}`}
                x={box.x}
                y={box.y}
                width={box.width}
                height={KEY}
                rx={8}
                fill="var(--color-accent)"
                className="hands-key-hit"
              />
            )}
            <text
              x={box.cx}
              y={box.cy + 6}
              textAnchor="middle"
              className="fill-text font-mono text-[17px] font-bold"
            >
              {box.key.id === " " ? "" : keyName(box.key)}
            </text>
            {bumps && indexHome.has(box.key.base) && (
              <rect
                x={box.cx - 7}
                y={box.y + KEY - 9}
                width={14}
                height={3}
                rx={1.5}
                className="hands-bump fill-text"
              />
            )}
          </g>
        );
      })}

      {/* Mains : paumes, puis doigts (articulation fixe, bout mobile). */}
      <g opacity={0.9}>
        {hands.palms.map((palm, i) => (
          <rect
            key={i}
            x={palm.x}
            y={palm.y}
            width={palm.width}
            height={palm.height}
            rx={34}
            fill={SKIN}
            stroke={SKIN_DARK}
            strokeWidth={2}
          />
        ))}
        {hands.fingers.map((f, i) => {
          const tapping =
            pressed !== null &&
            (f.finger === pressedFinger ||
              (f.finger === "thumb" && pressed.char === " "));
          const base = `translate(${String(f.x)}px, ${String(f.y)}px) rotate(${String(f.angle)}deg)`;
          return (
            <g key={i}>
              <rect
                x={-FINGER_WIDTH / 2}
                y={-1}
                width={FINGER_WIDTH}
                height={1}
                fill={SKIN}
                className="hands-finger"
                style={{ transform: `${base} scaleY(${String(f.length)})` }}
              />
              <circle cx={f.x} cy={f.y} r={FINGER_WIDTH / 2} fill={SKIN} />
              <g
                className="hands-finger"
                style={{
                  transform: `${base} translateY(${String(-f.length)}px)`,
                }}
              >
                <g
                  key={tapping ? `tap-${String(pressed.count)}` : "rest"}
                  className={tapping ? "hands-tap" : undefined}
                >
                  <circle
                    r={FINGER_WIDTH / 2}
                    fill={SKIN}
                    stroke={SKIN_DARK}
                    strokeWidth={1.5}
                  />
                  <ellipse
                    cy={-3}
                    rx={7}
                    ry={6}
                    fill={FINGER_COLORS[f.finger]}
                    stroke={SKIN_DARK}
                    strokeWidth={1}
                  />
                </g>
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
});
