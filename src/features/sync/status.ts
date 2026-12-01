import { useSyncExternalStore } from "react";

export type SyncPhase =
  /** Pas de compte connecté. */
  | "off"
  | "syncing"
  | "synced"
  /** Hors ligne : les changements partiront au retour du réseau. */
  | "offline"
  | "error"
  /** Le compte a été utilisé avec une version plus récente de l'app. */
  | "outdated";

export interface SyncStatus {
  phase: SyncPhase;
  /** Heure de la dernière synchronisation réussie. */
  lastSyncedAt: number | null;
}

let status: SyncStatus = { phase: "off", lastSyncedAt: null };
const listeners = new Set<() => void>();

export function setSyncStatus(next: Partial<SyncStatus>): void {
  status = { ...status, ...next };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSyncStatus(): SyncStatus {
  return status;
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, getSyncStatus);
}
