import { memo, useState } from "react";
import { X } from "lucide-react";
import type { Status } from "../typing/engine";
import {
  LIVE_START,
  liveClacPreference,
  nextLive,
  type LiveLine,
  type LiveState,
} from "./live";
import { Mascot } from "./Mascot";
import { MASCOT_NAME } from "./messages";
import { useT } from "../../shared/i18n";

interface Props {
  status: Status;
  target: string;
  input: string;
}

const IDLE: LiveLine = {
  mood: "wave",
  text: {
    fr: "Doigts sur la rangée de repos… et c'est parti !",
    en: "Fingers on the home row… and off we go!",
  },
};
const RUNNING: LiveLine = {
  mood: "happy",
  text: { fr: "Je te regarde, vas-y !", en: "I'm watching, go for it!" },
};
const FINISHED: LiveLine = {
  mood: "cheer",
  text: { fr: "Terminé ! Voyons ça…", en: "Done! Let's see…" },
};

/** Le dessin ne change qu'avec l'humeur, pas à chaque touche. */
const MemoMascot = memo(Mascot);

/**
 * Clac à côté de la zone de frappe : il réagit en direct (départ, séries
 * sans faute, fautes, fin du texte). Une seule mise à jour d'état par
 * frappe, calculée en O(1).
 */
export function LiveClac({ status, target, input }: Props) {
  const t = useT();
  const [shown, setShown] = useState(() => liveClacPreference.load() === "on");
  // Suit la saisie d'un rendu à l'autre (mise à jour pendant le rendu,
  // comme le recommande react.dev, sans effet).
  const [state, setState] = useState<LiveState>(LIVE_START);
  if (state.length !== input.length) {
    setState(nextLive(state, input, target));
  }
  if (!shown) {
    return (
      <button
        type="button"
        onClick={() => {
          liveClacPreference.save("on");
          setShown(true);
        }}
        className="self-start rounded-xl px-2 py-1 text-sm font-bold text-subtle hover:text-text"
      >
        {t({ fr: "Afficher", en: "Show" })} {MASCOT_NAME}
      </button>
    );
  }
  const line =
    status === "idle"
      ? IDLE
      : status === "finished"
        ? FINISHED
        : (state.line ?? RUNNING);
  const key = status === "running" ? `said-${String(state.said)}` : status;

  return (
    <div className="flex w-full max-w-3xl items-end gap-2 lg:w-52 lg:flex-col lg:items-center lg:gap-1">
      <MemoMascot mood={line.mood} size={88} className="shrink-0" />
      <p
        key={key}
        className="relative mb-6 animate-pop rounded-2xl border-2 border-border bg-surface px-3 py-2 text-left text-sm font-extrabold text-text lg:order-first lg:mb-2 lg:text-center lg:text-base"
      >
        <span className="sr-only">{`${MASCOT_NAME}${t({ fr: " : ", en: ": " })}`}</span>
        {t(line.text)}
      </p>
      <button
        type="button"
        aria-label={`${t({ fr: "Masquer", en: "Hide" })} ${MASCOT_NAME}`}
        title={`${t({ fr: "Masquer", en: "Hide" })} ${MASCOT_NAME}`}
        onClick={() => {
          liveClacPreference.save("off");
          setShown(false);
        }}
        className="mb-6 ml-auto rounded-lg p-1 text-subtle hover:text-text lg:mb-0 lg:ml-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
