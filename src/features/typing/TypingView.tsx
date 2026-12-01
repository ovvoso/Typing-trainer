import type { ReactNode } from "react";
import type { Status } from "./engine";
import { TypingArea } from "./TypingArea";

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
}: Props) {
  return (
    <div className="flex flex-col items-center gap-6">
      {header}
      {note && <p className="-mt-2 text-sm text-subtle">{note}</p>}
      {race}

      <div
        className="h-8 text-3xl text-accent-ink tabular-nums"
        aria-live="off"
      >
        {status === "running" && live}
      </div>

      <TypingArea target={target} input={input} dimmed={status === "idle"} />

      <p className="text-sm text-subtle">
        {status === "idle" ? "commence à taper pour démarrer" : " "}
      </p>
    </div>
  );
}
