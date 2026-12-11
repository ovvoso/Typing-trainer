import { useEffect, useRef } from "react";
import { Flag, Ghost as GhostIcon } from "lucide-react";
import type { Status } from "../typing/engine";
import { ghostChars, type Ghost } from "./ghost";
import { useLocale, type Locale } from "../../shared/i18n";

interface Props {
  ghost: Ghost;
  /** Longueur de la piste, en caractères. */
  length: number;
  /** Caractères justes de l'utilisateur. */
  typed: number;
  status: Status;
  /** Début de la partie (`performance.now()`), ou `null`. */
  startedAt: number | null;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Place un coureur sur la piste (transformation seule : pas de mise en page). */
function place(element: HTMLElement | null, progress: number) {
  if (element) {
    element.style.transform = `translateX(${String(clamp(progress) * 100)}%)`;
  }
}

/** Écart avec le fantôme, en toutes lettres. */
function gapText(
  status: Props["status"],
  gap: number,
  wpm: number,
  locale: Locale,
): string {
  const n = Math.abs(gap);
  const s = n > 1 ? "s" : "";
  if (locale === "en") {
    if (status === "idle") return `Your record: ${String(wpm)} wpm`;
    if (gap === 0) return "Neck and neck!";
    return gap > 0
      ? `${String(n)} character${s} ahead`
      : `${String(n)} character${s} behind`;
  }
  if (status === "idle") return `Ton record : ${String(wpm)} mpm`;
  if (gap === 0) return "Au coude-à-coude !";
  return gap > 0
    ? `${String(n)} caractère${s} d'avance`
    : `${String(n)} caractère${s} de retard`;
}

/**
 * Piste de course : l'utilisateur et son fantôme. Le fantôme avance à chaque
 * image (requestAnimationFrame) sans faire réafficher React ; l'écart se met
 * à jour au même rythme.
 */
export function GhostTrack({ ghost, length, typed, status, startedAt }: Props) {
  const locale = useLocale();
  const ghostRef = useRef<HTMLDivElement>(null);
  const gapRef = useRef<HTMLSpanElement>(null);
  const typedRef = useRef(typed);
  const safeLength = Math.max(1, length);

  useEffect(() => {
    typedRef.current = typed;
  }, [typed]);

  useEffect(() => {
    const showGap = (ghostTyped: number) => {
      if (!gapRef.current) return;
      const gap = Math.round(typedRef.current - ghostTyped);
      gapRef.current.textContent = gapText(status, gap, ghost.wpm, locale);
      if (status === "idle") delete gapRef.current.dataset.lead;
      else gapRef.current.dataset.lead = gap >= 0 ? "true" : "false";
    };

    if (status !== "running" || startedAt === null) {
      place(ghostRef.current, 0);
      showGap(0);
      return;
    }
    let frame = 0;
    const step = () => {
      const ghostTyped = ghostChars(ghost.wpm, performance.now() - startedAt);
      place(ghostRef.current, ghostTyped / safeLength);
      showGap(ghostTyped);
      frame = requestAnimationFrame(step);
    };
    step();
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [ghost.wpm, safeLength, status, startedAt, locale]);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-1.5">
      <div
        aria-hidden="true"
        className="relative h-9 rounded-full border-2 border-border bg-surface"
      >
        <Flag
          size={16}
          strokeWidth={2.5}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-subtle"
        />
        <div className="absolute inset-y-0 right-8 left-4">
          <div
            ref={ghostRef}
            className="absolute inset-0 will-change-transform"
          >
            <span className="absolute top-1/2 left-0 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-purple/25 text-xp-ink">
              <GhostIcon size={18} strokeWidth={2.5} />
            </span>
          </div>
          <div
            className="absolute inset-0 transition-transform duration-150 ease-out"
            style={{
              transform: `translateX(${String(clamp(typed / safeLength) * 100)}%)`,
            }}
          >
            <span className="absolute top-1/2 left-0 flex h-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent px-2 text-xs font-black text-on-accent">
              {locale === "en" ? "You" : "Toi"}
            </span>
          </div>
        </div>
      </div>
      <span
        ref={gapRef}
        role="status"
        aria-live="off"
        className="self-center text-xs font-extrabold text-subtle tabular-nums data-[lead=false]:text-xp-ink data-[lead=true]:text-success"
      />
    </div>
  );
}
