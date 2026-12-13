import type { ReactNode } from "react";
import { LiveClac } from "../mascot/LiveClac";
import type { Status } from "./engine";
import { KeyboardGate } from "./KeyboardGate";
import { TypingArea } from "./TypingArea";
import { useT } from "../../shared/i18n";

interface Props {
  /** Réglages (entraînement libre) ou en-tête de la leçon. */
  header: ReactNode;
  /** Ligne d'information sous l'en-tête (ex. touches ciblées). */
  note?: ReactNode;
  /** Course contre le fantôme, au-dessus du texte. */
  race?: ReactNode;
  status: Status;
  /** Compte à rebours ou vitesse en direct, affiché pendant la partie. */
  live: ReactNode;
  target: string;
  input: string;
  /** Clac réagit à côté du texte (pas pendant le test certifié). */
  clac?: boolean;
}

/** Zone de frappe commune à l'entraînement libre et aux leçons. */
export function TypingView({
  header,
  note,
  race,
  status,
  live,
  target,
  input,
  clac = false,
}: Props) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-6">
      {header}
      <KeyboardGate />
      {note && <p className="-mt-2 text-sm text-subtle">{note}</p>}
      {race}

      <div
        className="h-8 text-3xl text-accent-ink tabular-nums"
        aria-live="off"
      >
        {status === "running" && live}
      </div>

      {clac ? (
        <div className="flex w-full flex-col items-center gap-3 lg:flex-row lg:items-center lg:justify-center lg:gap-6">
          <LiveClac status={status} target={target} input={input} />
          <div className="w-full min-w-0 lg:flex-1">
            <TypingArea
              target={target}
              input={input}
              dimmed={status === "idle"}
            />
          </div>
        </div>
      ) : (
        <TypingArea target={target} input={input} dimmed={status === "idle"} />
      )}

      <p className="text-sm text-subtle">
        {status === "idle"
          ? t({
              fr: "commence à taper pour démarrer",
              en: "start typing to begin",
            })
          : " "}
      </p>
    </div>
  );
}
