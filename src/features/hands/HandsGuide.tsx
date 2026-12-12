import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Coffee,
  Eye,
  Footprints,
  Hand,
  Map as MapIcon,
  Monitor,
  type LucideIcon,
} from "lucide-react";
import { goBack, hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { Confetti } from "../../shared/ui/Confetti";
import { ProgressBar } from "../../shared/ui/ProgressBar";
import { useLayout } from "../keyboard/LayoutContext";
import { FINGER_LABELS, type Finger, type Layout } from "../keyboard/layout";
import type { Lesson } from "../lessons/catalog";
import { nextLesson } from "../lessons/progress";
import { MascotSays, type Mood } from "../mascot/Mascot";
import { userData } from "../sync/userData";
import { FINGERS, homeKeys } from "./geometry";
import { KeyboardHands } from "./KeyboardHands";
import { HandsLookPicker } from "./HandsLookPicker";
import { loadLook, saveLook, type HandsLook } from "./look";
import { useLocale, useT, type Locale, type Text } from "../../shared/i18n";

interface Props {
  lesson: Lesson;
}

const close = () => {
  goBack(hrefFor("lessons"));
};

const keyLabel = (char: string, locale: Locale) =>
  char === " " ? (locale === "en" ? "space" : "espace") : char.toUpperCase();

/**
 * Touches à taper dans l'ordre. Chaque bonne touche fait avancer ; une
 * mauvaise est signalée sans bloquer.
 */
function useKeySequence(sequence: readonly string[]) {
  const [index, setIndex] = useState(0);
  const [pressed, setPressed] = useState<{
    char: string;
    count: number;
  } | null>(null);
  const [wrong, setWrong] = useState(0);
  const done = index >= sequence.length;

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      const expected = sequence[index];
      if (expected === undefined) return;
      if (e.key === " ") e.preventDefault();
      const char = e.key.toLowerCase();
      setPressed((p) => ({ char, count: (p?.count ?? 0) + 1 }));
      if (char === expected) setIndex(index + 1);
      else setWrong((w) => w + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [sequence, index, done]);

  return {
    index,
    done,
    pressed,
    wrong,
    skip: () => {
      setIndex(sequence.length);
    },
  };
}

/** Touches de repos, de l'auriculaire gauche à l'auriculaire droit. */
function homeRow(layout: Layout): string[] {
  const home = homeKeys(layout);
  return FINGERS.map((f) => home.get(f)?.base ?? "").filter(Boolean);
}

/** Une touche de la rangée du haut pour chaque doigt (démonstration). */
function reaches(layout: Layout): { finger: Finger; char: string }[] {
  const top = layout.rows[1] ?? [];
  const out: { finger: Finger; char: string }[] = [];
  for (const finger of FINGERS) {
    const key = top.find((k) => k.finger === finger);
    if (key) out.push({ finger, char: key.base });
  }
  // Puis quelques touches du bas, index d'abord.
  const bottom = layout.rows[3] ?? [];
  for (const finger of ["left-index", "right-index", "left-middle"] as const) {
    const key = bottom.find((k) => k.finger === finger);
    if (key) out.push({ finger, char: key.base });
  }
  return out;
}

interface StepProps {
  layout: Layout;
  look: HandsLook;
  onReady: () => void;
}

function Exercise({
  sequence,
  look,
  onReady,
  children,
  zones = false,
  bumps = false,
}: {
  sequence: readonly string[];
  look: HandsLook;
  onReady: () => void;
  children?: ReactNode;
  zones?: boolean;
  bumps?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const { index, done, pressed, wrong, skip } = useKeySequence(sequence);
  useEffect(() => {
    if (done) onReady();
  }, [done, onReady]);
  const expected = sequence[index];
  const layout = useLayout();
  const finger = expected
    ? layout.rows.flat().find((k) => k.base === expected)?.finger
    : expected === " "
      ? "thumb"
      : undefined;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {children}
      <ol
        className="flex flex-wrap justify-center gap-2"
        aria-label={t({ fr: "Touches", en: "Keys" })}
      >
        {sequence.map((char, i) => (
          <li
            key={i}
            aria-current={i === index ? "step" : undefined}
            className={`flex h-11 min-w-11 items-center justify-center rounded-xl border-2 border-b-4 px-2 font-mono text-lg font-black ${
              i < index
                ? "border-success bg-success/15 text-text"
                : i === index
                  ? "animate-glow border-accent bg-surface text-accent-ink"
                  : "border-border bg-surface text-subtle"
            }`}
          >
            {keyLabel(char, locale)}
          </li>
        ))}
      </ol>
      <p className="h-6 text-sm font-bold text-subtle" aria-live="polite">
        {done
          ? t({ fr: "Bravo, c'est tout bon !", en: "Well done, all correct!" })
          : expected === " "
            ? t({
                fr: "Appuie sur espace avec un pouce.",
                en: "Press space with a thumb.",
              })
            : t({
                fr: `Appuie sur ${keyLabel(expected ?? "", "fr")} avec ton ${finger ? FINGER_LABELS[finger].fr : "doigt"}.`,
                en: `Press ${keyLabel(expected ?? "", "en")} with your ${finger ? FINGER_LABELS[finger].en : "finger"}.`,
              })}
        {wrong > 0 && !done && (
          <span key={wrong} className="ml-2 inline-block animate-shake">
            {t({ fr: "Pas celle-là !", en: "Not that one!" })}
          </span>
        )}
      </p>
      <KeyboardHands
        look={look}
        label={t({
          fr: "Clavier avec les mains en position de repos",
          en: "Keyboard with hands in the home position",
        })}
        highlight={expected ? new Set([expected]) : undefined}
        pressed={pressed}
        zones={zones}
        bumps={bumps}
      />
      {!done && (
        <Button variant="ghost" onClick={skip}>
          {t({
            fr: "Je n'ai pas de clavier, passer",
            en: "I don't have a keyboard, skip",
          })}
        </Button>
      )}
    </div>
  );
}

const POSTURE: readonly { Icon: LucideIcon; text: Text }[] = [
  {
    Icon: Monitor,
    text: {
      fr: "L'écran face à toi, le haut à hauteur des yeux.",
      en: "Screen in front of you, its top at eye level.",
    },
  },
  {
    Icon: Hand,
    text: {
      fr: "Poignets légers, au-dessus du clavier, sans les écraser sur la table.",
      en: "Light wrists, above the keyboard, not pressed on the desk.",
    },
  },
  {
    Icon: Eye,
    text: {
      fr: "Les yeux sur l'écran, pas sur le clavier.",
      en: "Eyes on the screen, not on the keyboard.",
    },
  },
  {
    Icon: Footprints,
    text: {
      fr: "Dos droit contre le dossier, pieds à plat, coudes à angle droit.",
      en: "Back straight against the chair, feet flat, elbows at a right angle.",
    },
  },
  {
    Icon: Coffee,
    text: {
      fr: "Une petite pause toutes les 20 minutes.",
      en: "A short break every 20 minutes.",
    },
  },
];

function Posture({ onReady }: StepProps) {
  const t = useT();
  useEffect(onReady, [onReady]);
  return (
    <ul className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
      {POSTURE.map(({ Icon, text }, i) => (
        <li
          key={text.fr}
          className="flex animate-slide-up items-center gap-3 rounded-2xl border-2 border-border bg-surface p-4 text-left font-bold text-text"
          style={{ animationDelay: `${String(200 + i * 120)}ms` }}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent-ink">
            <Icon size={24} aria-hidden="true" />
          </span>
          {t(text)}
        </li>
      ))}
    </ul>
  );
}

function Bumps({ layout, look, onReady }: StepProps) {
  const home = homeKeys(layout);
  const sequence = useMemo(
    () =>
      [home.get("left-index")?.base, home.get("right-index")?.base].filter(
        (c): c is string => c !== undefined,
      ),
    [home],
  );
  return <Exercise sequence={sequence} look={look} onReady={onReady} bumps />;
}

function HomeRow({ layout, look, onReady }: StepProps) {
  const sequence = useMemo(() => homeRow(layout), [layout]);
  return <Exercise sequence={sequence} look={look} onReady={onReady} bumps />;
}

/** Démonstration : chaque doigt monte sur sa touche, puis revient. */
function Columns({ layout, look, onReady }: StepProps) {
  const t = useT();
  useEffect(onReady, [onReady]);
  const list = useMemo(() => reaches(layout), [layout]);
  const home = useMemo(() => homeKeys(layout), [layout]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 900);
    return () => {
      clearInterval(timer);
    };
  }, []);
  // Un temps sur deux : le doigt revient sur sa touche de repos.
  const current = list[Math.floor(tick / 2) % list.length];
  const out = tick % 2 === 0 ? current : undefined;
  const back = current ? home.get(current.finger)?.base : undefined;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="h-6 font-bold text-text" aria-hidden="true">
        {current &&
          t({
            fr: `Ton ${FINGER_LABELS[current.finger].fr} ${out ? "va sur" : "revient sur"} ${keyLabel(out ? current.char : (back ?? ""), "fr")}`,
            en: `Your ${FINGER_LABELS[current.finger].en} ${out ? "goes to" : "comes back to"} ${keyLabel(out ? current.char : (back ?? ""), "en")}`,
          })}
      </p>
      <KeyboardHands
        look={look}
        label={t({
          fr: "Chaque couleur montre les touches d'un doigt ; un doigt sort de sa touche de repos puis y revient",
          en: "Each color shows one finger's keys; a finger leaves its home key and comes back",
        })}
        zones
        reach={out ?? null}
        highlight={out ? new Set([out.char]) : undefined}
      />
    </div>
  );
}

function Thumbs({ look, onReady }: StepProps) {
  const sequence = useMemo(() => [" ", " "], []);
  return <Exercise sequence={sequence} look={look} onReady={onReady} />;
}

function Final({ layout, look, onReady }: StepProps) {
  const sequence = useMemo(() => {
    const row = homeRow(layout);
    const order = [3, 4, 2, 5, 1, 6, 0, 7, 3, 4];
    return order.map((i) => row[i] ?? "").filter(Boolean);
  }, [layout]);
  return (
    <Exercise sequence={sequence} look={look} onReady={onReady} zones bumps />
  );
}

interface Step {
  title: Text;
  mood: Mood;
  say: Text;
  Body: (props: StepProps) => ReactNode;
}

const STEPS: readonly Step[] = [
  {
    title: { fr: "Bien installé", en: "Sit well" },
    mood: "wave",
    say: {
      fr: "Avant de taper, on s'installe comme un pro. Une bonne posture, c'est plus de vitesse et zéro douleur !",
      en: "Before typing, let's sit like a pro. Good posture means more speed and zero pain!",
    },
    Body: Posture,
  },
  {
    title: { fr: "Les repères", en: "The bumps" },
    mood: "think",
    say: {
      fr: "Touche le clavier : deux petits reliefs t'attendent sous tes index. Pose tes index dessus, sans regarder.",
      en: "Feel the keyboard: two small bumps wait under your index fingers. Rest your index fingers on them without looking.",
    },
    Body: Bumps,
  },
  {
    title: { fr: "La position de repos", en: "The home position" },
    mood: "happy",
    say: {
      fr: "Les autres doigts se posent à côté, un par touche. C'est ta maison : tu y reviens toujours.",
      en: "The other fingers rest beside them, one per key. This is home: you always come back here.",
    },
    Body: HomeRow,
  },
  {
    title: { fr: "Chaque doigt sa colonne", en: "One column per finger" },
    mood: "think",
    say: {
      fr: "Chaque couleur, c'est un doigt. Il tape toutes les touches de sa couleur, puis revient à la maison.",
      en: "Each color is a finger. It types every key of its color, then comes back home.",
    },
    Body: Columns,
  },
  {
    title: { fr: "Les pouces", en: "The thumbs" },
    mood: "happy",
    say: {
      fr: "Les pouces restent au-dessus de la barre d'espace. Pour une majuscule, Maj se tient avec l'auriculaire de l'autre main.",
      en: "Thumbs stay above the space bar. For a capital, hold Shift with the pinky of the other hand.",
    },
    Body: Thumbs,
  },
  {
    title: { fr: "À toi de jouer", en: "Your turn" },
    mood: "encourage",
    say: {
      fr: "Dernier exercice : tape les touches sans regarder tes mains. Je regarde !",
      en: "Last exercise: type the keys without looking at your hands. I'm watching!",
    },
    Body: Final,
  },
];

/** Enregistre le guide comme terminé (trois étoiles). */
function complete(lesson: Lesson) {
  const lessons = userData.get().lessons;
  userData.set({
    lessons: {
      ...lessons,
      [lesson.id]: {
        bestWpm: 0,
        bestAcc: 100,
        ...lessons[lesson.id],
        passed: true,
        stars: 3,
      },
    },
  });
}

/**
 * Première leçon : la posture, les repères F et J, la position de repos,
 * les colonnes de chaque doigt et les pouces, avec des mains dessinées sur
 * le clavier, puis un petit exercice.
 */
export function HandsGuide({ lesson }: Props) {
  const t = useT();
  const layout = useLayout();
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const [look, setLook] = useState(loadLook);
  const current = STEPS[step];
  const markReady = useMemo(
    () => () => {
      setReady(true);
    },
    [],
  );

  if (finished) {
    const next = nextLesson(lesson);
    return (
      <section className="flex flex-col items-center gap-6 text-center">
        <Confetti />
        <MascotSays mood="cheer" size={128}>
          {t({
            fr: "Tes mains sont prêtes ! Maintenant, on apprend les touches une par une.",
            en: "Your hands are ready! Now let's learn the keys one by one.",
          })}
        </MascotSays>
        <h1 className="text-3xl font-black text-text">
          {t({ fr: "Mains en place !", en: "Hands in place!" })}
        </h1>
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              navigate(hrefFor("lessons"), true);
            }}
            icon={<MapIcon size={20} aria-hidden="true" />}
          >
            {t({ fr: "La carte", en: "The map" })}
          </Button>
          {next && (
            <Button
              size="lg"
              autoFocus
              onClick={() => {
                navigate(hrefFor("lessons", next.id), true);
              }}
              icon={<ArrowRight size={20} aria-hidden="true" />}
            >
              {t({ fr: "Leçon suivante", en: "Next lesson" })}
            </Button>
          )}
        </div>
      </section>
    );
  }
  if (!current) return null;
  const { Body } = current;
  const last = step === STEPS.length - 1;

  return (
    <section
      aria-labelledby="hands-title"
      className="flex flex-col items-center gap-6 text-center"
    >
      <div className="flex w-full max-w-3xl items-center gap-4">
        <Button
          variant="ghost"
          onClick={close}
          aria-label={t({ fr: "Retour à la carte", en: "Back to the map" })}
          className="!px-2"
          icon={<ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />}
        />
        <ProgressBar
          label={t({ fr: "Avancement du guide", en: "Guide progress" })}
          value={(step + (ready ? 1 : 0)) / STEPS.length}
        />
      </div>
      <header className="flex flex-col gap-1">
        <span className="text-sm font-extrabold tracking-wider text-subtle uppercase">
          {t(lesson.name)} · {step + 1} / {STEPS.length}
        </span>
        <h1 id="hands-title" className="text-3xl font-black text-text">
          {t(current.title)}
        </h1>
      </header>
      <MascotSays key={`say-${String(step)}`} mood={current.mood} size={96}>
        {t(current.say)}
      </MascotSays>
      <Body
        key={`body-${String(step)}`}
        layout={layout}
        look={look}
        onReady={markReady}
      />
      <HandsLookPicker
        value={look}
        onChange={(next) => {
          setLook(next);
          saveLook(next);
        }}
      />
      <div className="flex flex-wrap justify-center gap-3">
        {step > 0 && (
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              setStep(step - 1);
              setReady(false);
            }}
            icon={<ArrowLeft size={20} aria-hidden="true" />}
          >
            {t({ fr: "Retour", en: "Back" })}
          </Button>
        )}
        <Button
          size="lg"
          disabled={!ready}
          onClick={() => {
            if (last) {
              complete(lesson);
              setFinished(true);
            } else {
              setStep(step + 1);
              setReady(false);
            }
          }}
          icon={<ArrowRight size={20} aria-hidden="true" />}
        >
          {last
            ? t({ fr: "Terminer", en: "Finish" })
            : t({ fr: "Suivant", en: "Next" })}
        </Button>
      </div>
    </section>
  );
}
