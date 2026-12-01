import {
  createCollection,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { deviceId } from "../../shared/id";

/** Objectifs proposés, en minutes de frappe par jour. */
export const GOAL_CHOICES = [5, 10, 15, 30] as const;
export type GoalMinutes = (typeof GOAL_CHOICES)[number];
export const DEFAULT_GOAL: GoalMinutes = 10;

/** Nombre de jours conservés (au-delà, la série est déjà connue). */
export const DAYS_KEPT = 400;

export interface DayEntry {
  /**
   * Temps de frappe de la journée en millisecondes, par appareil. Chaque
   * appareil ne fait qu'augmenter son propre compteur : la fusion prend le
   * maximum par appareil, puis on additionne.
   */
  ms: Record<string, number>;
  /** Objectif atteint ce jour-là (reste acquis si l'objectif change ensuite). */
  met: boolean;
}

export interface DailyState {
  goalMinutes: GoalMinutes;
  /** Date du dernier changement d'objectif (le plus récent l'emporte). */
  goalUpdatedAt: number;
  /** Clé : date locale `AAAA-MM-JJ`. */
  days: Record<string, DayEntry>;
}

/** Temps total d'une journée, tous appareils confondus. */
export function dayMs(entry: DayEntry | undefined): number {
  if (!entry) return 0;
  let total = 0;
  for (const ms of Object.values(entry.ms)) total += ms;
  return total;
}

export function isGoalMinutes(value: unknown): value is GoalMinutes {
  return GOAL_CHOICES.some((choice) => choice === value);
}

function isDayEntry(value: unknown): value is DayEntry {
  return (
    isRecord(value) &&
    isRecord(value.ms) &&
    Object.values(value.ms).every((ms) => isFiniteNumber(ms) && ms >= 0) &&
    typeof value.met === "boolean"
  );
}

function parseDaily(data: unknown): DailyState | null {
  if (!isRecord(data) || !isRecord(data.days)) return null;
  const days: Record<string, DayEntry> = {};
  for (const [key, entry] of Object.entries(data.days)) {
    // Un jour abîmé ne doit pas faire perdre toute la série.
    if (DAY_KEY.test(key) && isDayEntry(entry)) days[key] = entry;
  }
  return {
    goalMinutes: isGoalMinutes(data.goalMinutes)
      ? data.goalMinutes
      : DEFAULT_GOAL,
    goalUpdatedAt: isFiniteNumber(data.goalUpdatedAt) ? data.goalUpdatedAt : 0,
    days,
  };
}

/** Version 1 : un seul compteur par jour, attribué à cet appareil. */
function migrateV1(data: unknown): unknown {
  if (!isRecord(data) || !isRecord(data.days)) return data;
  const device = deviceId();
  const days: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(data.days)) {
    days[key] =
      isRecord(entry) && isFiniteNumber(entry.ms)
        ? { ms: { [device]: entry.ms }, met: entry.met }
        : entry;
  }
  return { ...data, goalUpdatedAt: 0, days };
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export const dailyStore = createCollection<DailyState>({
  name: "daily",
  version: 2,
  defaultValue: () => ({
    goalMinutes: DEFAULT_GOAL,
    goalUpdatedAt: 0,
    days: {},
  }),
  migrations: { 1: migrateV1 },
  parse: parseDaily,
});

export function loadDaily(): DailyState {
  return dailyStore.load();
}

/** Date locale au format `AAAA-MM-JJ` (le jour de l'utilisateur, pas l'UTC). */
export function dayKey(time: number): string {
  const d = new Date(time);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

/** Même heure, `offset` jours plus tôt ou plus tard (gère les changements d'heure). */
function shiftDays(time: number, offset: number): number {
  const d = new Date(time);
  d.setDate(d.getDate() + offset);
  return d.getTime();
}

function goalMs(minutes: GoalMinutes): number {
  return minutes * 60_000;
}

/** Ne garde que les `DAYS_KEPT` jours les plus récents. */
function prune(days: Record<string, DayEntry>): Record<string, DayEntry> {
  const keys = Object.keys(days);
  if (keys.length <= DAYS_KEPT) return days;
  const kept: Record<string, DayEntry> = {};
  for (const key of keys.sort().slice(-DAYS_KEPT)) {
    const entry = days[key];
    if (entry) kept[key] = entry;
  }
  return kept;
}

/** Ajoute du temps de frappe à la journée de `now` et sauvegarde. */
export function addPractice(
  state: DailyState,
  ms: number,
  now: number,
): DailyState {
  if (!(ms > 0)) return state;
  const key = dayKey(now);
  const device = deviceId();
  const previous = state.days[key] ?? { ms: {}, met: false };
  const counters = {
    ...previous.ms,
    [device]: (previous.ms[device] ?? 0) + Math.round(ms),
  };
  const entry: DayEntry = { ms: counters, met: previous.met };
  entry.met ||= dayMs(entry) >= goalMs(state.goalMinutes);
  const next: DailyState = {
    ...state,
    days: prune({ ...state.days, [key]: entry }),
  };
  dailyStore.save(next);
  return next;
}

/** Change l'objectif ; la journée en cours est réévaluée, les jours passés restent acquis. */
export function setGoal(
  state: DailyState,
  goalMinutes: GoalMinutes,
  now: number,
): DailyState {
  const key = dayKey(now);
  const today = state.days[key];
  const next: DailyState = {
    goalMinutes,
    goalUpdatedAt: now,
    days: today
      ? {
          ...state.days,
          [key]: {
            ms: today.ms,
            met: today.met || dayMs(today) >= goalMs(goalMinutes),
          },
        }
      : state.days,
  };
  dailyStore.save(next);
  return next;
}

export interface DailySummary {
  /** Temps de frappe aujourd'hui, en millisecondes. */
  todayMs: number;
  goalMs: number;
  /** Progression du jour entre 0 et 1. */
  ratio: number;
  metToday: boolean;
  /**
   * Jours consécutifs où l'objectif est atteint. Tant que la journée n'est
   * pas finie, une série qui s'arrête hier est toujours en cours.
   */
  streak: number;
}

export function summarize(state: DailyState, now: number): DailySummary {
  const today = state.days[dayKey(now)];
  const todayMs = dayMs(today);
  const target = goalMs(state.goalMinutes);
  const metToday = today?.met ?? false;

  let streak = 0;
  let cursor = metToday ? now : shiftDays(now, -1);
  while (state.days[dayKey(cursor)]?.met) {
    streak++;
    cursor = shiftDays(cursor, -1);
  }

  return {
    todayMs,
    goalMs: target,
    ratio: Math.min(1, todayMs / target),
    metToday,
    streak,
  };
}

/**
 * Fusion de deux états (ex. deux appareils). Commutative et idempotente :
 * - l'objectif le plus récemment choisi l'emporte ;
 * - pour chaque jour, maximum de chaque compteur d'appareil, et un jour validé
 *   le reste.
 */
export function mergeDaily(
  a: Readonly<DailyState>,
  b: Readonly<DailyState>,
): DailyState {
  const goal =
    a.goalUpdatedAt > b.goalUpdatedAt ||
    (a.goalUpdatedAt === b.goalUpdatedAt && a.goalMinutes >= b.goalMinutes)
      ? a
      : b;

  const days: Record<string, DayEntry> = { ...a.days };
  for (const [key, entry] of Object.entries(b.days)) {
    const cur = days[key];
    if (!cur) {
      days[key] = entry;
      continue;
    }
    const ms = { ...cur.ms };
    for (const [device, value] of Object.entries(entry.ms)) {
      ms[device] = Math.max(ms[device] ?? 0, value);
    }
    days[key] = { ms, met: cur.met || entry.met };
  }

  return {
    goalMinutes: goal.goalMinutes,
    goalUpdatedAt: goal.goalUpdatedAt,
    days: prune(days),
  };
}
