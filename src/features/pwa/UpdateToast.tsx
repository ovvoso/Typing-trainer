import { useRegisterSW } from "virtual:pwa-register/react";

/** Vérification d'une nouvelle version toutes les heures (app restée ouverte). */
const UPDATE_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Enregistre le service worker et informe l'utilisateur :
 * - quand l'app est prête à fonctionner hors ligne ;
 * - quand une nouvelle version est disponible (il choisit quand l'appliquer,
 *   pour ne jamais couper une partie).
 */
export function UpdateToast() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      window.setInterval(() => {
        if (navigator.onLine) void registration.update();
      }, UPDATE_INTERVAL_MS);
    },
  });

  if (!offlineReady && !needRefresh) return null;

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 z-20 flex max-w-md items-center gap-4 rounded-xl border border-muted bg-surface px-4 py-3 text-sm shadow-xl"
    >
      <span className="text-text">
        {needRefresh
          ? "Une nouvelle version de frappe est disponible."
          : "frappe est prête à fonctionner hors ligne."}
      </span>
      <div className="flex shrink-0 gap-2">
        {needRefresh && (
          <button
            onClick={() => {
              void updateServiceWorker();
            }}
            className="rounded-md bg-accent px-3 py-1.5 text-bg transition-opacity hover:opacity-90"
          >
            Mettre à jour
          </button>
        )}
        <button
          onClick={close}
          className="rounded-md px-3 py-1.5 text-subtle transition-colors hover:text-text"
        >
          {needRefresh ? "Plus tard" : "OK"}
        </button>
      </div>
    </div>
  );
}
