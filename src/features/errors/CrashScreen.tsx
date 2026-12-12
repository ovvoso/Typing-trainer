import { lazy, Suspense } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { ErrorBoundary } from "./ErrorBoundary";
import { isChunkLoadError } from "./errors";
import { useT } from "../../shared/i18n";

/*
 * La mascotte est chargée à la demande (elle n'alourdit pas le premier
 * chargement) ; si elle ne peut pas l'être, l'écran s'affiche sans elle.
 */
const Mascot = lazy(() =>
  import("../mascot/Mascot").then((m) => ({ default: m.Mascot })),
);

const nothing = () => null;

/** Écran affiché quand l'app plante : Clac, l'explication, et deux sorties. */
export function CrashScreen({
  error,
  onReset,
}: {
  error: Error;
  onReset: () => void;
}) {
  const t = useT();
  const offline = isChunkLoadError(error);
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <div className="h-[154px]">
        <ErrorBoundary fallback={nothing}>
          <Suspense fallback={null}>
            <Mascot mood="encourage" size={140} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <h1 className="text-3xl font-black text-text sm:text-4xl">
        {offline
          ? t({
              fr: "Clac n'arrive pas à charger la suite",
              en: "Clac cannot load what comes next",
            })
          : t({
              fr: "Oups, Clac s'est emmêlé les touches",
              en: "Oops, Clac got his keys tangled",
            })}
      </h1>
      <p className="max-w-md text-lg text-subtle">
        {offline
          ? t({
              fr: "Vérifie ta connexion, puis recharge la page : une nouvelle version de frappe est peut-être en ligne.",
              en: "Check your connection, then reload the page: a new version of frappe may be online.",
            })
          : t({
              fr: "Une erreur inattendue a interrompu l'app. Tes progrès sont bien enregistrés : recharge la page pour reprendre.",
              en: "An unexpected error stopped the app. Your progress is saved: reload the page to continue.",
            })}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          size="lg"
          icon={<RotateCcw size={20} strokeWidth={2.5} aria-hidden="true" />}
          onClick={() => {
            window.location.reload();
          }}
        >
          {t({ fr: "Recharger la page", en: "Reload the page" })}
        </Button>
        <Button
          size="lg"
          variant="secondary"
          icon={<ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />}
          onClick={() => {
            navigate(`/${hrefFor("lessons")}`, true);
            onReset();
          }}
        >
          {t({ fr: "Retour aux leçons", en: "Back to lessons" })}
        </Button>
      </div>
      <details className="max-w-md text-sm text-subtle">
        <summary className="cursor-pointer font-bold">
          {t({ fr: "Détails techniques", en: "Technical details" })}
        </summary>
        <p className="mt-2 font-mono break-words">{error.message}</p>
      </details>
    </main>
  );
}
