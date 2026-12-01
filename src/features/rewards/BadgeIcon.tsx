import type { LucideIcon } from "lucide-react";
import {
  Crosshair,
  Flame,
  Gauge,
  GraduationCap,
  Mountain,
  Star,
  Timer,
  Zap,
} from "lucide-react";
import type { BadgeId } from "./badges";

const BADGE_LOOKS: Readonly<
  Record<BadgeId, { Icon: LucideIcon; color: string; filled: boolean }>
> = {
  streak: { Icon: Flame, color: "var(--color-streak)", filled: true },
  xp: { Icon: Zap, color: "var(--color-purple)", filled: true },
  lessons: {
    Icon: GraduationCap,
    color: "var(--color-success)",
    filled: false,
  },
  perfect: { Icon: Star, color: "var(--color-accent)", filled: true },
  speed: { Icon: Gauge, color: "var(--color-info)", filled: false },
  flawless: { Icon: Crosshair, color: "var(--color-teal)", filled: false },
  chapters: { Icon: Mountain, color: "var(--color-indigo)", filled: false },
  time: { Icon: Timer, color: "var(--color-pink)", filled: false },
};

/**
 * Médaille d'un badge : pastille colorée et niveau. Grisée tant que le
 * badge n'est pas obtenu.
 */
export function BadgeIcon({
  id,
  level,
  size = 72,
}: {
  id: BadgeId;
  level: number;
  size?: number;
}) {
  const { Icon, color, filled } = BADGE_LOOKS[id];
  const earned = level > 0;
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0"
      style={{ width: size, height: size }}
    >
      <span
        className={`flex size-full items-center justify-center rounded-[30%] border-b-4 ${earned ? "text-on-bright" : "bg-border text-subtle"}`}
        style={
          earned
            ? {
                backgroundColor: color,
                borderColor: `color-mix(in oklab, ${color}, black 30%)`,
              }
            : {
                borderColor:
                  "color-mix(in oklab, var(--color-border), black 25%)",
              }
        }
      >
        <Icon
          size={size * 0.5}
          strokeWidth={2.2}
          className={filled && earned ? "fill-current" : ""}
        />
      </span>
      {earned && (
        <span className="absolute -right-1.5 -bottom-1.5 flex size-7 items-center justify-center rounded-full border-2 border-surface bg-text text-xs font-black text-bg">
          {level}
        </span>
      )}
    </span>
  );
}
