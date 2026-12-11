import { memo, useId, useMemo, type CSSProperties } from "react";
import { FINGER_COLORS } from "../keyboard/fingerColors";
import { useLayout } from "../keyboard/LayoutContext";
import { keyName, type Finger } from "../keyboard/layout";
import {
  boardFor,
  handsPose,
  HANDS_HEIGHT,
  homeKeys,
  KEY,
  TIP,
  type FingerPose,
  type HandPose,
} from "./geometry";
import { HAND_TYPES, SKINS, type HandsLook } from "./look";
import { useLocale } from "../../shared/i18n";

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
  /** Mains d'homme ou de femme, et couleur de peau. */
  look: HandsLook;
  /** Nom accessible de l'illustration. */
  label: string;
}

const f1 = (n: number) => String(Math.round(n * 10) / 10);

/**
 * Un doigt en aplat, vu de dessus : les deux premières phalanges (qui
 * s'allongent quand le doigt va chercher une touche), puis le bout arrondi
 * dont l'ongle prend la couleur du doigt.
 */
function FingerShape({
  pose,
  tapping,
  tapKey,
}: {
  pose: FingerPose;
  tapping: boolean;
  tapKey: number;
}) {
  const w = pose.width / 2;
  const wb = w * 1.15;
  // Dessin fait pour la longueur au repos ; étiré si le doigt va plus loin.
  const top = -(pose.rest - TIP * 0.4);
  const stretch = (pose.length - TIP * 0.4) / (pose.rest - TIP * 0.4);
  const base = `translate(${f1(pose.x)}px, ${f1(pose.y)}px) rotate(${f1(pose.angle)}deg)`;
  const thumb = pose.name === "thumb";
  const bottom = thumb ? 20 : 12;
  const body = [
    `M ${f1(-wb)} ${f1(bottom)}`,
    `L ${f1(-w)} ${f1(top)}`,
    `L ${f1(w)} ${f1(top)}`,
    `L ${f1(wb)} ${f1(bottom)}`,
    `C ${f1(wb)} ${f1(bottom + wb * 1.2)} ${f1(-wb)} ${f1(bottom + wb * 1.2)} ${f1(-wb)} ${f1(bottom)}`,
    "Z",
  ].join(" ");
  // Bout du doigt : arrondi, l'ongle centré sur la touche.
  const e = w * pose.tip;
  // Ongle centré sur la touche (et donc sous la lettre).
  const arc = e / 2 - w * 0.45;
  const low = TIP * 0.6;
  const side = `M ${f1(-w)} ${f1(low)} L ${f1(-w)} ${f1(arc)} A ${f1(w)} ${f1(e)} 0 0 1 ${f1(w)} ${f1(arc)} L ${f1(w)} ${f1(low)}`;
  const nailLow = arc + w * 0.9;
  const nail = `M ${f1(-w)} ${f1(nailLow)} L ${f1(-w)} ${f1(arc)} A ${f1(w)} ${f1(e)} 0 0 1 ${f1(w)} ${f1(arc)} L ${f1(w)} ${f1(nailLow)} Q 0 ${f1(nailLow + w * 0.35)} ${f1(-w)} ${f1(nailLow)} Z`;
  return (
    <g>
      <g
        className="hands-finger"
        style={{ transform: `${base} scaleY(${stretch.toFixed(3)})` }}
      >
        <path
          d={body}
          fill="var(--skin)"
          className="hands-outline"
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
          <path d={`${side} Z`} fill="var(--skin)" />
          <path d={nail} fill={FINGER_COLORS[pose.finger]} />
          <path d={side} className="hands-outline" fill="none" />
          <path
            d={`M ${f1(-w)} ${f1(nailLow)} Q 0 ${f1(nailLow + w * 0.35)} ${f1(w)} ${f1(nailLow)}`}
            className="hands-outline"
            fill="none"
          />
          {/* Reflet sur l'ongle. */}
          <ellipse
            cx={f1(-w * 0.42)}
            cy={f1(arc - e * 0.25)}
            rx={f1(w * 0.16)}
            ry={f1(e * 0.3)}
            fill="#fff"
            opacity={0.55}
          />
        </g>
      </g>
    </g>
  );
}

/** Manche et poignet : chemise et veste, ou chemisier et bracelet. */
function Sleeve({
  hand,
  look,
  bottom,
}: {
  hand: HandPose;
  look: HandsLook;
  bottom: number;
}) {
  const style = HAND_TYPES[look.type];
  const { cx, half, y } = hand.wrist;
  const outer = hand.side === "left" ? -1 : 1;
  const cuffY = y + 2;
  const sleeveY = cuffY + 16;
  return (
    <g>
      <rect
        x={cx - half - 9}
        y={sleeveY}
        width={half * 2 + 18}
        height={bottom - sleeveY + 4}
        fill={style.sleeve}
      />
      <rect
        x={outer < 0 ? cx - half - 9 : cx + half - 3}
        y={sleeveY}
        width={12}
        height={bottom - sleeveY + 4}
        fill={style.sleeveDark}
      />
      <rect
        x={cx - half - 5}
        y={cuffY}
        width={half * 2 + 10}
        height={20}
        rx={5}
        fill={style.cuff}
        stroke={style.cuffLine}
        strokeWidth={1.5}
      />
      {look.type === "homme" && (
        <circle
          cx={cx - outer * (half - 4)}
          cy={cuffY + 10}
          r={2.6}
          fill={style.cuffLine}
        />
      )}
    </g>
  );
}

/** Bracelet doré au poignet (mains de femme). */
function Bracelet({ hand, look }: { hand: HandPose; look: HandsLook }) {
  const style = HAND_TYPES[look.type];
  const { cx, half, y } = hand.wrist;
  return (
    <>
      {style.bracelet && (
        <rect
          x={cx - half - 1}
          y={y - 9}
          width={half * 2 + 2}
          height={6}
          rx={3}
          fill={style.bracelet}
          className="hands-outline"
        />
      )}
    </>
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
  look,
  label,
}: Props) {
  const locale = useLocale();
  const layout = useLayout();
  const uid = useId().replace(/:/g, "");
  const board = boardFor(layout);
  const hands = useMemo(
    () => handsPose(layout, look.type, reach ?? undefined),
    [layout, look.type, reach],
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
  const palette = SKINS[look.skin];
  const pressedBox = pressed ? board.byChar.get(pressed.char) : undefined;
  const pressedFinger = pressedBox?.key.finger;
  const width = board.width;
  const height = board.bottom + HANDS_HEIGHT;
  const shadow = `${uid}-shadow`;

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
        <filter id={shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="3"
            floodColor="#1b2030"
            floodOpacity="0.2"
          />
        </filter>
        {hands.map((hand) => (
          <clipPath key={hand.side} id={`${uid}-clip-${hand.side}`}>
            <path d={hand.back} />
          </clipPath>
        ))}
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
              {box.key.id === " " ? "" : box.key.base}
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

      {hands.map((hand) => (
        <g key={hand.side} filter={`url(#${shadow})`}>
          <Sleeve hand={hand} look={look} bottom={height} />
          {/* Le pouce naît sous le bord de la main. */}
          <FingerShape
            pose={hand.thumb}
            tapping={pressed !== null && pressed.char === " "}
            tapKey={pressed?.count ?? 0}
          />
          {hand.fingers.map((pose) => (
            <FingerShape
              key={`${hand.side}-${pose.name}`}
              pose={pose}
              tapping={pressed !== null && pose.finger === pressedFinger}
              tapKey={pressed?.count ?? 0}
            />
          ))}
          <path d={hand.back} fill="var(--skin)" />
          <g clipPath={`url(#${uid}-clip-${hand.side})`}>
            <ellipse {...hand.shade} fill={palette.dark} />
          </g>
          <path d={hand.back} fill="none" className="hands-outline" />
          <Bracelet hand={hand} look={look} />
        </g>
      ))}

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
            {keyName(box.key, locale)}
          </text>
        );
      })}
    </svg>
  );
});
