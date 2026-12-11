import { useSyncExternalStore } from "react";
import type { Collection } from "../../shared/storage";
import {
  historyStore,
  mergeHistory,
  type HistoryState,
} from "../stats/history";
import {
  mergeProgress,
  progressStore,
  type LessonProgress,
} from "../lessons/progress";
import { dailyStore, mergeDaily, type DailyState } from "../goals/daily";
import {
  heatmapStore,
  mergeHeatmaps,
  type HeatmapState,
} from "../keyboard/heatmap";
import {
  mergeMissedWords,
  missedWordsStore,
  type MissedWordsState,
} from "../review/missedWords";
import {
  mergeRewards,
  rewardsStore,
  type RewardsState,
} from "../rewards/rewards";

/** Toutes les données de progression d'un utilisateur, synchronisées. */
export interface UserData {
  history: HistoryState;
  lessons: LessonProgress;
  daily: DailyState;
  heatmap: HeatmapState;
  /** XP et quêtes du jour. */
  rewards: RewardsState;
  /** Mots ratés (révision ciblée). */
  words: MissedWordsState;
}

export type UserDataKey = keyof UserData;

export const USER_DATA_KEYS = [
  "history",
  "lessons",
  "daily",
  "heatmap",
  "rewards",
  "words",
] as const satisfies readonly UserDataKey[];

/** Stockage local et fusion de chaque partie des données. */
export const userDataParts: {
  readonly [K in UserDataKey]: {
    store: Collection<UserData[K]>;
    merge: (a: UserData[K], b: UserData[K]) => UserData[K];
  };
} = {
  history: { store: historyStore, merge: mergeHistory },
  lessons: { store: progressStore, merge: mergeProgress },
  daily: { store: dailyStore, merge: mergeDaily },
  heatmap: { store: heatmapStore, merge: mergeHeatmaps },
  rewards: { store: rewardsStore, merge: mergeRewards },
  words: { store: missedWordsStore, merge: mergeMissedWords },
};

function loadAll(): UserData {
  return {
    history: historyStore.load(),
    lessons: progressStore.load(),
    daily: dailyStore.load(),
    heatmap: heatmapStore.load(),
    rewards: rewardsStore.load(),
    words: missedWordsStore.load(),
  };
}

/** Fusionne puis enregistre une partie des données. */
function mergePart<K extends UserDataKey>(
  key: K,
  local: UserData[K],
  remote: UserData[K],
): UserData[K] {
  const { store, merge } = userDataParts[key];
  const merged = merge(local, remote);
  store.save(merged);
  return merged;
}

/** Remplace puis enregistre une partie des données. */
function replacePart<K extends UserDataKey>(
  key: K,
  remote: UserData[K] | undefined,
): UserData[K] {
  const { store } = userDataParts[key];
  if (remote === undefined) {
    store.clear();
    return store.load();
  }
  store.save(remote);
  return remote;
}

type Listener = () => void;

let current: UserData | null = null;
const listeners = new Set<Listener>();
const localListeners = new Set<Listener>();

function get(): UserData {
  current ??= loadAll();
  return current;
}

function publish(next: UserData): void {
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Source unique des données de progression, partagée par l'interface et la
 * synchronisation. Les fonctions de chaque fonctionnalité (`saveRun`,
 * `addPractice`…) enregistrent déjà localement : le store garde la valeur en
 * mémoire et prévient les abonnés.
 */
export const userData = {
  get,
  subscribe,

  /** Changement fait sur cet appareil (fin de partie, objectif…). */
  set(patch: Partial<UserData>): void {
    publish({ ...get(), ...patch });
    for (const listener of localListeners) listener();
  },

  /** Appelé après chaque changement fait sur cet appareil. */
  onLocalChange(listener: Listener): () => void {
    localListeners.add(listener);
    return () => {
      localListeners.delete(listener);
    };
  },

  /** Fusionne les données d'un autre appareil (lues sur le serveur). */
  merge(remote: Partial<UserData>): void {
    const local = get();
    publish({
      history: remote.history
        ? mergePart("history", local.history, remote.history)
        : local.history,
      lessons: remote.lessons
        ? mergePart("lessons", local.lessons, remote.lessons)
        : local.lessons,
      daily: remote.daily
        ? mergePart("daily", local.daily, remote.daily)
        : local.daily,
      heatmap: remote.heatmap
        ? mergePart("heatmap", local.heatmap, remote.heatmap)
        : local.heatmap,
      rewards: remote.rewards
        ? mergePart("rewards", local.rewards, remote.rewards)
        : local.rewards,
      words: remote.words
        ? mergePart("words", local.words, remote.words)
        : local.words,
    });
  },

  /**
   * Remplace les données locales par celles d'un compte (connexion à un autre
   * compte que le précédent sur cet appareil).
   */
  replace(remote: Partial<UserData>): void {
    publish({
      history: replacePart("history", remote.history),
      lessons: replacePart("lessons", remote.lessons),
      daily: replacePart("daily", remote.daily),
      heatmap: replacePart("heatmap", remote.heatmap),
      rewards: replacePart("rewards", remote.rewards),
      words: replacePart("words", remote.words),
    });
  },

  /** Tests uniquement : relit le stockage local. */
  reload(): void {
    publish(loadAll());
  },
};

export function useUserData(): UserData {
  return useSyncExternalStore(subscribe, get);
}
