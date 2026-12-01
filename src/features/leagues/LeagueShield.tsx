import { divisionOf } from "./leagues";

/**
 * Écusson d'une division : bouclier aux couleurs de la ligue, avec une gemme
 * au centre. `muted` : division pas encore atteinte (gris).
 */
export function LeagueShield({
  division,
  size = 56,
  muted = false,
}: {
  division: number;
  size?: number;
  muted?: boolean;
}) {
  const color = muted ? "var(--color-muted)" : divisionOf(division).color;
  return (
    <svg
      viewBox="0 0 64 72"
      width={size}
      height={(size * 72) / 64}
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M32 4 L58 13 V36 C58 52 46 63 32 68 C18 63 6 52 6 36 V13 Z"
        fill={`color-mix(in oklab, ${color}, black 25%)`}
      />
      <path
        d="M32 4 L58 13 V36 C58 52 46 63 32 66 C18 63 6 52 6 36 V13 Z"
        fill={color}
        transform="translate(0 -2)"
      />
      <path
        d="M32 9 L53 16.5 V35 C53 48 43.5 57 32 61 Z"
        fill="#ffffff"
        opacity={0.18}
        transform="translate(0 -2)"
      />
      <path
        d="M32 20 L43 30 L32 48 L21 30 Z"
        fill="#ffffff"
        opacity={muted ? 0.5 : 0.92}
      />
      <path d="M21 30 H43 L32 20 Z" fill="#ffffff" opacity={0.55} />
    </svg>
  );
}
