import type { CSSProperties } from "react";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Calculator,
  Check,
  ChevronRight,
  Code2,
  Crown,
  GraduationCap,
  Headset,
  Lock,
  Newspaper,
  Play,
  Scale,
  Sheet,
  Stethoscope,
  Store,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { goBack, hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { ProgressBar } from "../../shared/ui/ProgressBar";
import { CHAPTER_COLORS } from "../lessons/colors";
import { Stars } from "../lessons/Stars";
import { passAccuracy, type Lesson } from "../lessons/catalog";
import type { LessonProgress, LessonStat } from "../lessons/store";
import { MascotSays } from "../mascot/Mascot";
import {
  EXAM_MINUTES,
  STAGE_TITLES,
  TRACKS,
  trackCertificateHref,
  trackHref,
  trackLessonState,
  tracksHref,
  trackSummary,
  type Track,
  type TrackIcon,
  type TrackLessonState,
} from "./tracks";
import { useT, type Text } from "../../shared/i18n";

const ICONS: Readonly<Record<TrackIcon, LucideIcon>> = {
  briefcase: Briefcase,
  table: Sheet,
  code: Code2,
  graduation: GraduationCap,
  headset: Headset,
  calculator: Calculator,
  scale: Scale,
  stethoscope: Stethoscope,
  newspaper: Newspaper,
  store: Store,
};

const GOLD = "bg-[#ffc21a] text-[#5c3d00]";

function TrackBadge({ track, size }: { track: Track; size: number }) {
  const Icon = ICONS[track.icon];
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl text-on-bright"
      style={{
        backgroundColor: CHAPTER_COLORS[track.color],
        width: size,
        height: size,
      }}
    >
      <Icon size={size * 0.55} aria-hidden="true" />
    </span>
  );
}

/** Invitation au-dessus de la carte des leçons. */
export function TracksCard() {
  const t = useT();
  return (
    <a
      href={tracksHref()}
      className="flex items-center gap-4 rounded-3xl border-2 border-info/40 bg-info/10 p-5 transition-colors hover:bg-info/15"
    >
      <span className="flex -space-x-3" aria-hidden="true">
        {TRACKS.slice(0, 4).map((track) => (
          <TrackBadge key={track.id} track={track} size={40} />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2 text-lg font-black text-text">
          {t({ fr: "Parcours métiers", en: "Career tracks" })}
          <Crown
            size={16}
            aria-label="frappe Pro"
            className="text-[#b07d00]"
            fill="currentColor"
          />
        </span>
        <span className="text-sm font-semibold text-subtle">
          {t({
            fr: "Secrétariat, saisie, code, études : entraîne-toi pour ton objectif.",
            en: "Office work, data entry, code, studies: train for your goal.",
          })}
        </span>
      </span>
      <ChevronRight size={24} aria-hidden="true" className="text-subtle" />
    </a>
  );
}

/** Liste des parcours, avec l'avancement de chacun. */
export function TracksHome({ progress }: { progress: LessonProgress }) {
  const t = useT();
  return (
    <section
      aria-labelledby="tracks-title"
      className="mx-auto flex w-full max-w-3xl flex-col gap-6"
    >
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          onClick={() => {
            goBack(hrefFor("lessons"));
          }}
          aria-label={t({ fr: "Retour à la carte", en: "Back to the map" })}
          className="!px-2"
          icon={<ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />}
        />
        <h1 id="tracks-title" className="text-3xl font-black text-text">
          {t({ fr: "Parcours métiers", en: "Career tracks" })}
        </h1>
      </div>
      <MascotSays mood="wave" size={96}>
        {t({
          fr: "Choisis ton objectif : je t'entraîne avec les textes de ton futur travail. La première leçon de chaque parcours est offerte !",
          en: "Pick your goal: I'll train you with texts from your future job. The first lesson of each track is free!",
        })}
      </MascotSays>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TRACKS.map((track) => {
          const sum = trackSummary(track, progress);
          return (
            <li key={track.id}>
              <a
                href={trackHref(track)}
                className="press flex h-full flex-col gap-3 rounded-3xl border-2 border-b-4 border-border bg-surface p-5 [--press:var(--color-border)]"
              >
                <span className="flex items-center gap-3">
                  <TrackBadge track={track} size={52} />
                  <span className="text-lg font-black text-text">
                    {t(track.title)}
                  </span>
                </span>
                <span className="text-sm font-semibold text-subtle">
                  {t(track.pitch)}
                </span>
                <span className="mt-auto flex items-center gap-3">
                  <ProgressBar
                    label={`${t({ fr: "Avancement :", en: "Progress:" })} ${t(track.title)}`}
                    value={sum.passed / sum.total}
                  />
                  <span className="shrink-0 text-sm font-black text-subtle tabular-nums">
                    {sum.passed}/{sum.total}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const STATE_TEXT: Readonly<Record<TrackLessonState, Text>> = {
  done: { fr: "validée", en: "passed" },
  open: { fr: "à faire", en: "to do" },
  locked: { fr: "verrouillée", en: "locked" },
  pro: { fr: "frappe Pro", en: "frappe Pro" },
};

/** Une leçon du parcours : état, objectif, étoiles. */
function TrackLessonRow({
  lesson,
  state,
  stat,
}: {
  lesson: Lesson;
  state: TrackLessonState;
  stat: LessonStat | undefined;
}) {
  const t = useT();
  const playable = state === "open" || state === "done";
  const test = lesson.kind === "test";
  const body = (
    <>
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-full border-b-4 ${
          state === "done"
            ? "border-black/20 bg-[var(--track)] text-on-bright"
            : state === "open"
              ? "border-black/20 bg-[var(--track)] text-on-bright ring-4 ring-[var(--track)]/30"
              : "border-border bg-border/60 text-subtle"
        }`}
      >
        {state === "done" ? (
          <Check size={24} strokeWidth={3} aria-hidden="true" />
        ) : state === "pro" ? (
          <Crown size={22} aria-hidden="true" fill="currentColor" />
        ) : state === "locked" ? (
          <Lock size={20} aria-hidden="true" />
        ) : test ? (
          <Trophy size={22} aria-hidden="true" />
        ) : (
          <Play size={22} aria-hidden="true" fill="currentColor" />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-black text-text">{t(lesson.name)}</span>
        <span className="text-sm font-semibold text-subtle">
          {test
            ? t({
                fr: `Pour réussir : ${String(lesson.minWpm ?? 0)} mots par minute et ${String(passAccuracy(lesson))} % de précision, sur environ ${String(EXAM_MINUTES)} minutes`,
                en: `To pass: ${String(lesson.minWpm ?? 0)} words per minute and ${String(passAccuracy(lesson))}% accuracy, for about ${String(EXAM_MINUTES)} minutes`,
              })
            : t({
                fr: `Objectif : ${String(lesson.targetWpm)} mots par minute`,
                en: `Goal: ${String(lesson.targetWpm)} words per minute`,
              })}
          <span className="sr-only">, {t(STATE_TEXT[state])}</span>
        </span>
      </span>
      {stat && stat.stars > 0 && <Stars count={stat.stars} />}
    </>
  );
  return (
    <li>
      {playable ? (
        <a
          href={hrefFor("lessons", lesson.id)}
          className="press flex items-center gap-4 rounded-2xl border-2 border-b-4 border-border bg-surface p-3 [--press:var(--color-border)]"
        >
          {body}
        </a>
      ) : (
        <div className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-border p-3">
          {body}
        </div>
      )}
    </li>
  );
}

/** Un parcours : ses étapes dans l'ordre, puis l'examen et le certificat. */
export function TrackPage({
  track,
  progress,
  pro,
}: {
  track: Track;
  progress: LessonProgress;
  pro: boolean;
}) {
  const t = useT();
  const sum = trackSummary(track, progress);
  const states = track.lessons.map((_, i) =>
    trackLessonState(track, i, progress, pro),
  );
  const next = track.lessons.find((_, i) => states[i] === "open");
  const blocked = !pro && states.includes("pro");
  return (
    <section
      aria-labelledby="track-title"
      className="mx-auto flex w-full max-w-2xl flex-col gap-6"
      style={{ "--track": CHAPTER_COLORS[track.color] } as CSSProperties}
    >
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          onClick={() => {
            goBack(tracksHref());
          }}
          aria-label={t({
            fr: "Retour aux parcours",
            en: "Back to the tracks",
          })}
          className="!px-2"
          icon={<ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />}
        />
        <TrackBadge track={track} size={56} />
        <div className="flex min-w-0 flex-col">
          <h1 id="track-title" className="text-2xl font-black text-text">
            {t(track.title)}
          </h1>
          <p className="text-sm font-semibold text-subtle">{t(track.pitch)}</p>
        </div>
      </div>

      {sum.certified && (
        <MascotSays mood="cheer" size={88}>
          {t({
            fr: "Parcours terminé, examen réussi ! Ton certificat t'attend en bas de la page.",
            en: "Track complete, exam passed! Your certificate is waiting at the bottom of the page.",
          })}
        </MascotSays>
      )}

      {track.stages.map((stage) => (
        <section
          key={stage.id}
          aria-labelledby={`stage-${String(stage.id)}`}
          className="flex flex-col gap-3"
        >
          <h2
            id={`stage-${String(stage.id)}`}
            className="text-sm font-black tracking-wide text-subtle uppercase"
          >
            {t(STAGE_TITLES[stage.id])}
          </h2>
          <ol className="flex flex-col gap-3">
            {stage.lessons.map((lesson) => {
              const i = track.lessons.indexOf(lesson);
              return (
                <TrackLessonRow
                  key={lesson.id}
                  lesson={lesson}
                  state={states[i] ?? "locked"}
                  stat={progress[lesson.id]}
                />
              );
            })}
          </ol>
        </section>
      ))}

      {sum.certified && (
        <a
          href={trackCertificateHref(track)}
          className={`press flex min-h-13 items-center justify-center gap-2 rounded-2xl px-6 font-extrabold tracking-wide uppercase [--press:#b98500] ${GOLD}`}
        >
          <Award size={22} aria-hidden="true" />
          {t({ fr: "Voir mon certificat", en: "See my certificate" })}
        </a>
      )}

      {next && (
        <Button
          size="lg"
          autoFocus
          onClick={() => {
            navigate(hrefFor("lessons", next.id));
          }}
          icon={<Play size={20} aria-hidden="true" />}
        >
          {next.kind === "test"
            ? t({ fr: "Passer l'examen", en: "Take the exam" })
            : t({ fr: "Continuer le parcours", en: "Continue the track" })}
        </Button>
      )}
      {blocked && (
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-[#e0a800] bg-[#ffc21a]/10 p-5 text-center">
          <p className="font-bold text-text">
            {t({
              fr: "La suite du parcours, son examen et son certificat font partie de frappe Pro.",
              en: "The rest of the track, its exam and its certificate are part of frappe Pro.",
            })}
          </p>
          <a
            href={hrefFor("pro")}
            className={`press flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 font-extrabold tracking-wide uppercase [--press:#b98500] ${GOLD}`}
          >
            <Crown size={20} aria-hidden="true" fill="currentColor" />
            {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
          </a>
        </div>
      )}
    </section>
  );
}
