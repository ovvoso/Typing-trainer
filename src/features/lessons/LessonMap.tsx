import { CHAPTER_COLORS } from "./colors";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import {
  Hand,
  Check,
  Crown,
  Keyboard,
  Lock,
  Star,
  Trophy,
  WholeWord,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useLayout } from "../keyboard/LayoutContext";
import {
  chaptersFor,
  lessonIndex,
  lessons,
  PASS_ACCURACY,
  type Chapter,
  type Lesson,
  type LessonKind,
} from "./catalog";
import { currentLesson, isUnlocked, type LessonProgress } from "./progress";
import { hrefFor } from "../../app/routes";
import { chapterComplete, isLegend, legendId } from "./legend";
import { CAST } from "../mascot/castIds";
import { CastMember } from "../mascot/Cast";
import { Mascot } from "../mascot/Mascot";
import { Stars } from "./Stars";
import { useT } from "../../shared/i18n";

interface Props {
  progress: LessonProgress;
  /** Abonné frappe Pro : défis légendaires ouverts. */
  pro: boolean;
  onStart: (lesson: Lesson) => void;
}

/** Leçons à côté desquelles se tient un ami de Clac (virages du chemin). */
const COMPANION_SLOTS = [2, 6];

/** Rang du premier ami de Clac de chaque chapitre. */
function castStartsOf(chapters: readonly Chapter[]): number[] {
  const starts: number[] = [];
  let count = 0;
  for (const chapter of chapters) {
    starts.push(count);
    count += COMPANION_SLOTS.filter((i) => i < chapter.lessons.length).length;
  }
  return starts;
}

const KIND_ICONS: Readonly<Record<LessonKind, LucideIcon>> = {
  drill: Keyboard,
  words: WholeWord,
  test: Trophy,
  speed: Zap,
  guide: Hand,
};

/** Décalage horizontal des pastilles : le chemin serpente. */
const ZIGZAG = [0, -1, -1.6, -1, 0, 1, 1.6, 1];

type NodeState = "done" | "current" | "open" | "locked";

/**
 * Carte du parcours : chapitres en bannières colorées, leçons en pastilles le
 * long d'un chemin. Une pastille ouvre une fiche avec le bouton de départ.
 */
export function LessonMap({ progress, pro, onStart }: Props) {
  const t = useT();
  const chapters = chaptersFor(useLayout().id);
  const current = currentLesson(progress);
  const [openId, setOpenId] = useState<string | null>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  // Arrivée sur la carte : la leçon en cours est centrée à l'écran, si elle
  // n'est pas déjà visible (le haut de la page reste alors en vue).
  useLayoutEffect(() => {
    const current = currentRef.current;
    if (
      current &&
      current.getBoundingClientRect().bottom > window.innerHeight - 96
    ) {
      current.scrollIntoView({ block: "center" });
    }
  }, []);

  // Fiche ouverte : clic à l'extérieur ou Échap pour la fermer.
  useEffect(() => {
    if (openId === null) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest("[data-lesson-node]")) setOpenId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenId(null);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  const totalStars = lessons.reduce(
    (sum, l) => sum + (progress[l.id]?.stars ?? 0),
    0,
  );

  // Les amis de Clac se succèdent d'un virage à l'autre, sans répétition
  // immédiate.
  const castStarts = useMemo(() => castStartsOf(chapters), [chapters]);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-black tracking-tight text-text">
          {t({ fr: "Leçons", en: "Lessons" })}
        </h1>
        <span className="flex items-center gap-2 rounded-2xl border-2 border-border px-3 py-1.5 font-black tabular-nums">
          <Star
            size={22}
            aria-hidden="true"
            className="fill-accent text-accent"
          />
          <span>
            {totalStars}
            <span className="text-subtle"> / {lessons.length * 3}</span>
          </span>
          <span className="sr-only">{t({ fr: "étoiles", en: "stars" })}</span>
        </span>
      </div>

      <ol className="flex flex-col gap-12">
        {chapters.map((chapter, chapterIndex) => (
          <ChapterSection
            key={chapter.id}
            chapter={chapter}
            index={chapterIndex}
            castStart={castStarts[chapterIndex] ?? 0}
            progress={progress}
            pro={pro}
            currentId={current?.id ?? null}
            openId={openId}
            onToggle={(id) => {
              setOpenId((prev) => (prev === id ? null : id));
            }}
            onStart={onStart}
            currentRef={currentRef}
          />
        ))}
      </ol>
    </div>
  );
}

function ChapterSection({
  chapter,
  index,
  castStart,
  progress,
  pro,
  currentId,
  openId,
  onToggle,
  onStart,
  currentRef,
}: {
  chapter: Chapter;
  index: number;
  /** Rang du premier ami de Clac du chapitre (ils défilent à tour de rôle). */
  castStart: number;
  progress: LessonProgress;
  pro: boolean;
  currentId: string | null;
  openId: string | null;
  onToggle: (id: string) => void;
  onStart: (lesson: Lesson) => void;
  currentRef: RefObject<HTMLLIElement>;
}) {
  const t = useT();
  const passed = chapter.lessons.filter((l) => progress[l.id]?.passed).length;
  const complete = chapterComplete(chapter, progress);
  const legend = isLegend(chapter, progress);
  const stars = chapter.lessons.reduce(
    (sum, l) => sum + (progress[l.id]?.stars ?? 0),
    0,
  );
  const first = chapter.lessons[0];
  // Chapitre pas encore ouvert : ses personnages dorment (gris, immobiles).
  const asleep = first ? !isUnlocked(lessonIndex(first), progress) : true;
  const style = { "--chapter": CHAPTER_COLORS[chapter.color] } as CSSProperties;

  return (
    <li style={style} className="flex flex-col gap-8">
      <header className="sticky top-[4.75rem] z-20 flex items-center justify-between gap-4 rounded-3xl bg-[var(--chapter)] px-5 py-4 text-on-bright shadow-[0_4px_0_color-mix(in_oklab,var(--chapter),black_30%)] xl:top-4">
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-extrabold tracking-wider uppercase">
            {t({ fr: "Chapitre", en: "Chapter" })} {index + 1}
          </span>
          <h2 className="truncate text-xl font-black">{t(chapter.title)}</h2>
          <p className="hidden text-sm font-semibold sm:block">
            {t(chapter.goal)}
          </p>
        </div>
        <span className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
          <span className="flex items-center gap-1.5 rounded-2xl bg-white/40 px-3 py-1.5 font-black tabular-nums">
            {legend ? (
              <Crown size={20} aria-hidden="true" fill="currentColor" />
            ) : complete ? (
              <Check size={20} strokeWidth={3} aria-hidden="true" />
            ) : null}
            {passed} / {chapter.lessons.length}
            <span className="sr-only">
              {t({ fr: "leçons validées", en: "lessons passed" })}
              {legend
                ? t({ fr: ", chapitre légendaire", en: ", legendary chapter" })
                : ""}
            </span>
          </span>
          <span className="flex items-center gap-1 rounded-2xl bg-white/40 px-3 py-1.5 font-black tabular-nums">
            <Star size={18} aria-hidden="true" fill="currentColor" />
            {stars} / {chapter.lessons.length * 3}
            <span className="sr-only">{t({ fr: "étoiles", en: "stars" })}</span>
          </span>
        </span>
      </header>

      {/* Marge haute : la bulle « Commencer » de la première leçon ne passe
          pas sous le bandeau du chapitre. */}
      <div className="relative pt-10">
        <ol className="flex flex-col items-center gap-6">
          {chapter.lessons.map((lesson, i) => {
            const globalIndex = lessonIndex(lesson);
            const stat = progress[lesson.id];
            const state: NodeState = stat?.passed
              ? "done"
              : lesson.id === currentId
                ? "current"
                : isUnlocked(globalIndex, progress)
                  ? "open"
                  : "locked";
            const offset =
              (ZIGZAG[i % ZIGZAG.length] ?? 0) * (index % 2 === 0 ? 1 : -1);
            // Clac attend à la leçon en cours ; ses amis, dans les virages.
            const slot = COMPANION_SLOTS.indexOf(i);
            const companion =
              state === "current" ? (
                <Mascot
                  mood="wave"
                  size={104}
                  className="h-auto w-20 sm:w-28"
                />
              ) : slot >= 0 ? (
                <CastMember
                  id={CAST[(castStart + slot) % CAST.length] ?? "mouse"}
                  asleep={asleep}
                  className="h-auto w-22 sm:w-36"
                />
              ) : null;
            return (
              <li
                key={lesson.id}
                ref={state === "current" ? currentRef : undefined}
                className={`relative flex flex-col items-center ${
                  openId === lesson.id ? "z-30" : ""
                }`}
                style={{
                  transform: `translateX(calc(${offset} * clamp(26px, 7vw, 48px)))`,
                }}
                data-lesson-node
              >
                <LessonNode
                  lesson={lesson}
                  number={i + 1}
                  total={chapter.lessons.length}
                  state={state}
                  stars={stat?.stars ?? 0}
                  bestWpm={stat?.bestWpm ?? null}
                  open={openId === lesson.id}
                  onToggle={() => {
                    onToggle(lesson.id);
                  }}
                  onStart={() => {
                    onStart(lesson);
                  }}
                />
                {companion && (
                  <span
                    className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${
                      offset > 0
                        ? "right-[calc(100%+1.25rem)] sm:right-[calc(100%+2.5rem)]"
                        : "left-[calc(100%+1.25rem)] sm:left-[calc(100%+2.5rem)]"
                    }`}
                  >
                    {companion}
                  </span>
                )}
              </li>
            );
          })}
          <li className="flex flex-col items-center">
            <LegendNode
              href={hrefFor("lessons", legendId(chapter))}
              title={t(chapter.title)}
              open={complete}
              done={legend}
              pro={pro}
            />
          </li>
        </ol>
      </div>
    </li>
  );
}

/**
 * Défi légendaire en fin de chapitre (frappe Pro) : couronne grise tant que
 * le chapitre n'est pas terminé, dorée ensuite.
 */
function LegendNode({
  href,
  title,
  open,
  done,
  pro,
}: {
  href: string;
  title: string;
  open: boolean;
  done: boolean;
  pro: boolean;
}) {
  const t = useT();
  const status = done
    ? t({ fr: "réussi", en: "completed" })
    : !open
      ? t({ fr: "verrouillé", en: "locked" })
      : pro
        ? t({ fr: "ouvert", en: "open" })
        : t({ fr: "avec frappe Pro", en: "with frappe Pro" });
  return (
    <a
      href={href}
      aria-label={t({
        fr: `Défi légendaire : ${title}, ${status}`,
        en: `Legendary challenge: ${title}, ${status}`,
      })}
      className="flex flex-col items-center gap-2"
    >
      <span
        className={`press relative flex h-24 w-24 items-center justify-center rounded-full ${
          open
            ? "bg-[#ffc21a] text-[#5c3d00] [--press:#b98500] hover:brightness-105"
            : "bg-border text-subtle [--press:color-mix(in_oklab,var(--color-border),black_35%)]"
        }`}
      >
        <Crown
          size={44}
          strokeWidth={2.5}
          aria-hidden="true"
          fill={done ? "currentColor" : "none"}
        />
        {open && !pro && !done && (
          <span className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-surface bg-text text-surface">
            <Lock size={16} strokeWidth={3} aria-hidden="true" />
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={`text-sm font-black tracking-wider uppercase ${open ? "text-text" : "text-subtle"}`}
      >
        {done
          ? t({ fr: "Légendaire", en: "Legendary" })
          : t({ fr: "Défi légendaire", en: "Legendary challenge" })}
      </span>
    </a>
  );
}

function LessonNode({
  lesson,
  number,
  total,
  state,
  stars,
  bestWpm,
  open,
  onToggle,
  onStart,
}: {
  lesson: Lesson;
  number: number;
  total: number;
  state: NodeState;
  stars: number;
  bestWpm: number | null;
  open: boolean;
  onToggle: () => void;
  onStart: () => void;
}) {
  const t = useT();
  const locked = state === "locked";
  const Icon = locked
    ? Lock
    : state === "done" && lesson.kind !== "test"
      ? Check
      : KIND_ICONS[lesson.kind];
  const big = lesson.kind === "test";
  const status =
    state === "done"
      ? t({
          fr: `validée, ${String(stars)} étoile${stars > 1 ? "s" : ""} sur 3`,
          en: `passed, ${String(stars)} star${stars > 1 ? "s" : ""} out of 3`,
        })
      : state === "locked"
        ? t({ fr: "verrouillée", en: "locked" })
        : state === "current"
          ? t({ fr: "à faire maintenant", en: "up next" })
          : t({ fr: "ouverte", en: "open" });

  return (
    <>
      {state === "current" && !open && (
        <span
          aria-hidden="true"
          className="animate-bounce-soft absolute -top-12 z-10 rounded-xl border-2 border-border bg-white px-3 py-1.5 text-sm font-black tracking-wide whitespace-nowrap text-[color-mix(in_oklab,var(--chapter),black_50%)] uppercase after:absolute after:top-full after:left-1/2 after:-mt-[2px] after:-translate-x-1/2 after:border-8 after:border-transparent after:border-t-border"
        >
          {t({ fr: "Commencer", en: "Start" })}
        </span>
      )}

      <span className="relative flex items-center justify-center">
        {state === "current" && (
          <span
            aria-hidden="true"
            className="absolute -inset-2.5 rounded-full border-[6px] border-[color-mix(in_oklab,var(--chapter),transparent_55%)]"
          />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-label={t({
            fr: `Leçon ${String(number)} sur ${String(total)} : ${lesson.name.fr}, ${status}`,
            en: `Lesson ${String(number)} of ${String(total)}: ${lesson.name.en}, ${status}`,
          })}
          className={`press relative flex items-center justify-center rounded-full ${
            big ? "h-24 w-24" : "h-[76px] w-[76px]"
          } ${
            locked
              ? "bg-border text-subtle [--press:color-mix(in_oklab,var(--color-border),black_35%)]"
              : "bg-[var(--chapter)] text-on-bright [--press:color-mix(in_oklab,var(--chapter),black_30%)] hover:brightness-105"
          }`}
        >
          <Icon size={big ? 40 : 32} strokeWidth={2.75} aria-hidden="true" />
        </button>
      </span>

      {state === "done" && (
        <span className="mt-2">
          <Stars count={stars} size={18} />
        </span>
      )}

      {open && (
        <LessonCard
          lesson={lesson}
          number={number}
          total={total}
          state={state}
          stars={stars}
          bestWpm={bestWpm}
          onStart={onStart}
        />
      )}
    </>
  );
}

function LessonCard({
  lesson,
  number,
  total,
  state,
  stars,
  bestWpm,
  onStart,
}: {
  lesson: Lesson;
  number: number;
  total: number;
  state: NodeState;
  stars: number;
  bestWpm: number | null;
  onStart: () => void;
}) {
  const t = useT();
  const locked = state === "locked";
  const keys = lesson.newKeys
    ? Array.from(new Set(lesson.newKeys))
    : lesson.words
      ? null
      : Array.from(new Set(lesson.keys));
  const rule =
    lesson.kind === "guide"
      ? t({
          fr: "Pas de chrono : suis les conseils de Clac.",
          en: "No timer: follow Clac's tips.",
        })
      : lesson.minWpm !== undefined
        ? t({
            fr: `${String(PASS_ACCURACY)} % de précision et ${String(lesson.minWpm)} mots par minute.`,
            en: `${String(PASS_ACCURACY)}% accuracy and ${String(lesson.minWpm)} words per minute.`,
          })
        : t({
            fr: `${String(PASS_ACCURACY)} % de précision.`,
            en: `${String(PASS_ACCURACY)}% accuracy.`,
          });

  return (
    <div
      role="dialog"
      aria-label={t(lesson.name)}
      className={`absolute top-full z-20 mt-4 flex w-64 flex-col gap-3 rounded-3xl p-5 shadow-2xl sm:w-80 ${
        locked
          ? "border-2 border-border bg-surface text-text"
          : "bg-[var(--chapter)] text-on-bright"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-lg leading-tight font-black">
            {t(lesson.name)}
          </span>
          <span className="text-sm font-bold">
            {t({
              fr: `Leçon ${String(number)} sur ${String(total)}`,
              en: `Lesson ${String(number)} of ${String(total)}`,
            })}
          </span>
        </div>
        {state === "done" && <Stars count={stars} size={18} />}
      </div>

      {keys && (
        <span
          className="flex flex-wrap gap-1.5"
          aria-label={t({ fr: "Touches", en: "Keys" })}
        >
          {keys.slice(0, 10).map((k) => (
            <kbd
              key={k}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg border-2 border-b-4 px-2 font-mono text-base font-bold ${
                locked
                  ? "border-border text-subtle"
                  : "border-black/20 bg-white/30"
              }`}
            >
              {k}
            </kbd>
          ))}
        </span>
      )}

      <p className="text-sm font-semibold opacity-90">
        {locked
          ? t({
              fr: "Valide les leçons précédentes pour ouvrir celle-ci.",
              en: "Pass the previous lessons to open this one.",
            })
          : state === "done" && bestWpm !== null
            ? t({
                fr: `Record : ${String(bestWpm)} mots par minute.`,
                en: `Best: ${String(bestWpm)} words per minute.`,
              })
            : `${t({ fr: "Pour valider :", en: "To pass:" })} ${rule}`}
      </p>

      {!locked && (
        <button
          type="button"
          onClick={onStart}
          className="press flex min-h-12 items-center justify-center rounded-2xl bg-white px-4 font-extrabold tracking-wide text-[color-mix(in_oklab,var(--chapter),black_45%)] uppercase [--press:rgb(0_0_0_/_0.25)]"
        >
          {state === "done"
            ? t({ fr: "Rejouer", en: "Play again" })
            : t({ fr: "Commencer", en: "Start" })}
        </button>
      )}
    </div>
  );
}
