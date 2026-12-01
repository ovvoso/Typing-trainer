import { syncOnce, type Remote } from "./engine";
import { userData } from "./userData";
import { setSyncStatus as setStatus } from "./status";

/** Attente après un changement local, pour regrouper les envois. */
export const PUSH_DELAY_MS = 2_000;
/** Délai minimal entre deux synchros au retour sur l'app. */
export const FOCUS_INTERVAL_MS = 60_000;
const RETRY_DELAYS_MS = [10_000, 30_000, 60_000, 300_000];

/** Fonction plutôt que valeur : l'état du réseau change pendant les `await`. */
function isOnline(): boolean {
  return navigator.onLine;
}

/**
 * Synchronise en arrière-plan tant que le compte est connecté : à la
 * connexion, après chaque changement local, au retour du réseau et quand
 * l'app revient au premier plan. Jamais pendant la frappe elle-même : les
 * changements n'arrivent qu'en fin de partie. Renvoie la fonction d'arrêt.
 */
export function startSync(remote: Remote, userId: string): () => void {
  let stopped = false;
  let running = false;
  let again = false;
  let failures = 0;
  let lastRunAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Lus via des fonctions : les valeurs changent pendant les `await`.
  const isStopped = () => stopped;
  const takeAgain = () => {
    const pending = again;
    again = false;
    return pending;
  };

  const schedule = (delay: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      void run();
    }, delay);
  };

  const run = async (): Promise<void> => {
    if (stopped) return;
    if (running) {
      again = true;
      return;
    }
    clearTimeout(timer);
    if (!isOnline()) {
      setStatus({ phase: "offline" });
      return;
    }
    running = true;
    lastRunAt = Date.now();
    setStatus({ phase: "syncing" });
    try {
      const result = await syncOnce(remote, userId);
      failures = 0;
      if (!isStopped()) {
        setStatus(
          result === "synced"
            ? { phase: "synced", lastSyncedAt: Date.now() }
            : { phase: "outdated" },
        );
      }
    } catch {
      if (!isStopped()) {
        setStatus({ phase: isOnline() ? "error" : "offline" });
        const delay =
          RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length - 1)];
        failures++;
        if (isOnline() && delay !== undefined) schedule(delay);
      }
    } finally {
      running = false;
    }
    if (takeAgain() && !isStopped()) await run();
  };

  const onOnline = () => {
    void run();
  };
  const onOffline = () => {
    if (!running) setStatus({ phase: "offline" });
  };
  const onVisible = () => {
    if (
      document.visibilityState === "visible" &&
      Date.now() - lastRunAt >= FOCUS_INTERVAL_MS
    ) {
      void run();
    }
  };
  const stopLocal = userData.onLocalChange(() => {
    schedule(PUSH_DELAY_MS);
  });

  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  document.addEventListener("visibilitychange", onVisible);
  void run();

  return () => {
    stopped = true;
    clearTimeout(timer);
    stopLocal();
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
    document.removeEventListener("visibilitychange", onVisible);
    setStatus({ phase: "off", lastSyncedAt: null });
  };
}
