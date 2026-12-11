import { useEffect } from "react";
import { Sparkles, WifiOff } from "lucide-react";
import { useT } from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { useRegisterSW } from "virtual:pwa-register/react";

/** Vérification d'une nouvelle version toutes les heures (app restée ouverte). */
const UPDATE_INTERVAL_MS = 60 * 60 * 1000;
/** Le message « hors ligne » disparaît seul après ce délai. */
export const OFFLINE_TOAST_MS = 10_000;

/**
 * Enregistre le service worker et informe l'utilisateur :
 * - quand l'app est prête à fonctionner hors ligne ;
 * - quand une nouvelle version est disponible (il choisit quand l'appliquer,
 *   pour ne jamais couper une partie).
 * Le premier message se ferme seul ; le second attend une réponse.
 */
export function UpdateToast() {
  const t = useT();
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

  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timer = window.setTimeout(() => {
      setOfflineReady(false);
    }, OFFLINE_TOAST_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [offlineReady, needRefresh, setOfflineReady]);

  if (!offlineReady && !needRefresh) return null;

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-20 z-30 mx-auto flex max-w-md flex-wrap items-center gap-3 rounded-3xl border-2 border-border bg-surface p-4 shadow-2xl md:right-6 md:bottom-6 md:left-auto"
    >
      <span className="flex flex-1 items-center gap-3 font-bold text-text">
        {needRefresh ? (
          <Sparkles
            size={24}
            aria-hidden="true"
            className="shrink-0 text-accent-ink"
          />
        ) : (
          <WifiOff
            size={24}
            aria-hidden="true"
            className="shrink-0 text-info"
          />
        )}
        {needRefresh
          ? t({
              fr: "Nouvelle version disponible.",
              en: "New version available.",
            })
          : t({
              fr: "Prête à fonctionner hors ligne.",
              en: "Ready to work offline.",
            })}
      </span>
      <div className="flex shrink-0 gap-2">
        <Button variant="ghost" onClick={close}>
          {needRefresh ? t({ fr: "Plus tard", en: "Later" }) : "OK"}
        </Button>
        {needRefresh && (
          <Button
            onClick={() => {
              void updateServiceWorker();
            }}
          >
            {t({ fr: "Mettre à jour", en: "Update" })}
          </Button>
        )}
      </div>
    </div>
  );
}
