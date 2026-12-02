import { lazy, Suspense } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { ErrorBoundary } from "./ErrorBoundary";
import { isChunkLoadError } from "./errors";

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
          ? "Clac n'arrive pas à charger la suite"
          : "Oups, Clac s'est emmêlé les touches"}
      </h1>
      <p className="max-w-md text-lg text-subtle">
        {offline
          ? "Vérifie ta connexion, puis recharge la page : une nouvelle version de frappe est peut-être en ligne."
          : "Une erreur inattendue a interrompu l'app. Tes progrès sont bien enregistrés : recharge la page pour reprendre."}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          size="lg"
          icon={<RotateCcw size={20} strokeWidth={2.5} aria-hidden="true" />}
          onClick={() => {
            window.location.reload();
          }}
        >
          Recharger la page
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
          Retour aux leçons
        </Button>
      </div>
      <details className="max-w-md text-sm text-subtle">
        <summary className="cursor-pointer font-bold">
          Détails techniques
        </summary>
        <p className="mt-2 font-mono break-words">{error.message}</p>
      </details>
    </main>
  );
}
