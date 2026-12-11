import { memo, useId, useMemo, type CSSProperties } from "react";
import { FINGER_COLORS } from "../keyboard/fingerColors";
import { useLayout } from "../keyboard/LayoutContext";
import { keyName, type Finger } from "../keyboard/layout";
import {
  boardFor,
  handsPose,
  homeKeys,
  KEY,
  TIP,
  type FingerPose,
} from "./geometry";
import { SKINS, type SkinId } from "./skin";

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
  /** Couleur de peau des mains. */
  skin: SkinId;
  /** Nom accessible de l'illustration. */
  label: string;
}

const f1 = (n: number) => String(Math.round(n * 10) / 10);

/**
 * Un doigt vu de dessus : deux premières phalanges (qui s'allongent quand
 * le doigt va chercher une touche), plis des articulations, puis la
 * dernière phalange et son ongle, de la couleur du doigt.
 */
function FingerShape({
  pose,
  ids,
  tapping,
  tapKey,
}: {
  pose: FingerPose;
  ids: { finger: string; nail: string };
  tapping: boolean;
  tapKey: number;
}) {
  const w = pose.width / 2;
  const wb = w * 1.06;
  const wm = w;
  const wt = w * 0.9;
  // Dessin fait pour la longueur au repos ; étiré si le doigt va plus loin.
  const top = -(pose.rest - TIP * 0.45);
  const mid = top * 0.52;
  const stretch = (pose.length - TIP * 0.45) / (pose.rest - TIP * 0.45);
  const base = `translate(${f1(pose.x)}px, ${f1(pose.y)}px) rotate(${f1(pose.angle)}deg)`;
  const thumb = pose.name === "thumb";
  // Base arrondie (visible pour le pouce, qui passe sur la main).
  const bottom = thumb ? 26 : 14;
  const body = [
    `M ${f1(-wb)} ${f1(bottom)}`,
    `C ${f1(-wb)} ${f1(mid * 0.4)} ${f1(-wm - 1)} ${f1(mid + 8)} ${f1(-wm)} ${f1(mid)}`,
    `C ${f1(-wm + 0.6)} ${f1(mid - 8)} ${f1(-wt)} ${f1(top + 10)} ${f1(-wt)} ${f1(top)}`,
    `L ${f1(wt)} ${f1(top)}`,
    `C ${f1(wt)} ${f1(top + 10)} ${f1(wm - 0.6)} ${f1(mid - 8)} ${f1(wm)} ${f1(mid)}`,
    `C ${f1(wm + 1)} ${f1(mid + 8)} ${f1(wb)} ${f1(mid * 0.4)} ${f1(wb)} ${f1(bottom)}`,
    `C ${f1(wb)} ${f1(bottom + wb * 1.3)} ${f1(-wb)} ${f1(bottom + wb * 1.3)} ${f1(-wb)} ${f1(bottom)}`,
    "Z",
  ].join(" ");
  // Dernière phalange : bout arrondi, centré sur la touche.
  const tipBottom = TIP * 0.55;
  const tip = `M ${f1(-wt)} ${f1(tipBottom)} L ${f1(-wt)} 0 A ${f1(wt)} ${f1(wt * 1.1)} 0 0 1 ${f1(wt)} 0 L ${f1(wt)} ${f1(tipBottom)} Z`;
  const nailW = wt * (thumb ? 1.1 : 1.22);
  const nailX = thumb ? -nailW / 2 + wt * 0.18 : -nailW / 2;
  return (
    <g>
      <g
        className="hands-finger"
        style={{ transform: `${base} scaleY(${stretch.toFixed(3)})` }}
      >
        <path
          d={body}
          fill={`url(#${ids.finger})`}
          className="hands-outline"
          vectorEffect="non-scaling-stroke"
        />
        {/* Plis de l'articulation du milieu. */}
        <path
          d={`M ${f1(-wm * 0.55)} ${f1(mid + 3)} Q 0 ${f1(mid - 2)} ${f1(wm * 0.55)} ${f1(mid + 3)} M ${f1(-wm * 0.4)} ${f1(mid + 7)} Q 0 ${f1(mid + 3)} ${f1(wm * 0.4)} ${f1(mid + 7)}`}
          className="hands-crease"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g
        className="hands-finger"
        style={{ transform: `${base} translateY(${f1(-pose.length)}px)` }}
      >
        <g
          key={tapping ? `tap-${String(tapKey)}` : "rest"}
          className={tapping ? "hands-tap" : undefined}
        >
          <path
            d={tip}
            fill={`url(#${ids.finger})`}
            className="hands-outline"
          />
          {/* Pli de la dernière articulation. */}
          <path
            d={`M ${f1(-wt * 0.6)} ${f1(tipBottom - 4)} Q 0 ${f1(tipBottom - 8)} ${f1(wt * 0.6)} ${f1(tipBottom - 4)}`}
            className="hands-crease"
          />
          {/* Ongle, verni de la couleur du doigt. */}
          <rect
            x={f1(nailX)}
            y={f1(-wt * 0.95)}
            width={f1(nailW)}
            height={f1(wt * 1.55)}
            rx={f1(nailW * 0.45)}
            fill={thumb ? FINGER_COLORS.thumb : FINGER_COLORS[pose.finger]}
            className="hands-nail"
          />
          <rect
            x={f1(nailX + nailW * 0.22)}
            y={f1(-wt * 0.8)}
            width={f1(nailW * 0.22)}
            height={f1(wt * 0.9)}
            rx={f1(nailW * 0.11)}
            fill={`url(#${ids.nail})`}
          />
        </g>
      </g>
    </g>
  );
}

/**
 * Clavier dessiné avec deux mains posées dessus, vues de dessus, doigts
 * sur la rangée de repos. Les doigts bougent par transformations CSS
 * seulement (aucun recalcul de mise en page).
 */
export const KeyboardHands = memo(function KeyboardHands({
  highlight,
  zones = false,
  reach = null,
  pressed = null,
  bumps = false,
  skin,
  label,
}: Props) {
  const layout = useLayout();
  const uid = useId().replace(/:/g, "");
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
  const palette = SKINS[skin];
  const pressedBox = pressed ? board.byChar.get(pressed.char) : undefined;
  const pressedFinger = pressedBox?.key.finger;
  const width = board.width;
  const height = board.bottom + 96;
  const ids = {
    finger: `${uid}-finger`,
    nail: `${uid}-nail`,
    back: `${uid}-back`,
    fade: `${uid}-fade`,
    mask: `${uid}-mask`,
    shadow: `${uid}-shadow`,
  };

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      className="mx-auto w-full max-w-2xl select-none"
      style={
        {
          "--skin": palette.base,
          "--skin-line": palette.line,
        } as CSSProperties
      }
    >
      <defs>
        <linearGradient id={ids.finger} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={palette.dark} />
          <stop offset="0.3" stopColor={palette.base} />
          <stop offset="0.55" stopColor={palette.light} />
          <stop offset="0.85" stopColor={palette.base} />
          <stop offset="1" stopColor={palette.dark} />
        </linearGradient>
        <radialGradient id={ids.back} cx="0.5" cy="0.25" r="0.8">
          <stop offset="0" stopColor={palette.light} />
          <stop offset="0.6" stopColor={palette.base} />
          <stop offset="1" stopColor={palette.dark} />
        </radialGradient>
        <linearGradient id={ids.nail} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* Le poignet s'efface vers le bas. */}
        <linearGradient id={ids.fade} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0.8" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={ids.mask} maskUnits="userSpaceOnUse">
          <rect width={width} height={height} fill={`url(#${ids.fade})`} />
        </mask>
        <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="5"
            stdDeviation="5"
            floodColor="#000"
            floodOpacity="0.22"
          />
        </filter>
      </defs>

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
              y={box.y + 2}
              width={box.width}
              height={KEY}
              rx={8}
              fill="var(--color-border)"
            />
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

      <g mask={`url(#${ids.mask})`} opacity={0.93}>
        {hands.map((hand) => (
          <g key={hand.side} filter={`url(#${ids.shadow})`}>
            {/* Le pouce naît sous le bord de la main. */}
            <FingerShape
              pose={hand.thumb}
              ids={ids}
              tapping={pressed !== null && pressed.char === " "}
              tapKey={pressed?.count ?? 0}
            />
            {hand.fingers.map((pose) => (
              <FingerShape
                key={`${hand.side}-${pose.name}`}
                pose={pose}
                ids={ids}
                tapping={pressed !== null && pose.finger === pressedFinger}
                tapKey={pressed?.count ?? 0}
              />
            ))}
            <path
              d={hand.back}
              fill={`url(#${ids.back})`}
              className="hands-outline"
            />

            {/* Jointures : reflets et tendons. */}
            {hand.knuckles.map((k, i) => (
              <g key={i}>
                <ellipse
                  cx={k.x}
                  cy={k.y}
                  rx={k.width * 0.32}
                  ry={4.5}
                  fill={palette.light}
                  opacity={0.7}
                />
                <path
                  d={`M ${f1(k.x)} ${f1(k.y + 8)} Q ${f1(k.x + (hand.side === "left" ? 4 : -4) * (i - 1.5))} ${f1(k.y + 50)} ${f1(k.x + (hand.side === "left" ? 8 : -8) * (1.5 - i) * 0.6)} ${f1(k.y + 100)}`}
                  className="hands-crease"
                  opacity={0.35}
                />
              </g>
            ))}
          </g>
        ))}
      </g>

      {/* Lettres sous les doigts, lisibles sur les ongles. */}
      {[...anchors, ...(reach ? [reach.char] : [])].map((char) => {
        const box = board.byChar.get(char);
        if (!box || box.key.id === " ") return null;
        return (
          <text
            key={`nail-${char}`}
            x={box.cx}
            y={box.cy + 1}
            textAnchor="middle"
            aria-hidden="true"
            className="hands-nail-label font-mono text-[12px] font-black"
          >
            {keyName(box.key)}
          </text>
        );
      })}
    </svg>
  );
});
