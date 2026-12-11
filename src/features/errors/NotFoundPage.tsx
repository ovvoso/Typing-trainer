import { ArrowLeft } from "lucide-react";
import { hrefFor, navigate } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { Mascot } from "../mascot/Mascot";
import { useT } from "../../shared/i18n";

function Keycap({ children }: { children: string }) {
  return (
    <span className="press grid size-20 place-items-center rounded-2xl border-2 border-border bg-surface text-5xl font-black text-text sm:size-24 sm:text-6xl">
      {children}
    </span>
  );
}

/**
 * Page introuvable : onglet ou leçon inconnus, ou chemin autre que la
 * racine. Le « 0 » de 404, c'est Clac.
 */
export function NotFoundPage() {
  const t = useT();
  return (
    <section
      aria-labelledby="not-found-title"
      className="flex flex-col items-center gap-6 py-6 text-center"
    >
      <p className="flex items-end gap-2 sm:gap-3">
        <span className="sr-only">
          {t({ fr: "Erreur 404", en: "Error 404" })}
        </span>
        <span aria-hidden="true" className="contents">
          <Keycap>4</Keycap>
          <Mascot mood="think" size={104} className="-mb-1" />
          <Keycap>4</Keycap>
        </span>
      </p>
      <h1
        id="not-found-title"
        className="text-3xl font-black text-text sm:text-4xl"
      >
        {t({ fr: "Cette page s'est envolée", en: "This page has flown away" })}
      </h1>
      <p className="max-w-md text-lg text-subtle">
        {t({
          fr: "Clac a cherché partout, même sous les touches du clavier, mais cette adresse ne mène à aucune page.",
          en: "Clac looked everywhere, even under the keyboard keys, but this address leads to no page.",
        })}
      </p>
      <Button
        size="lg"
        icon={<ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />}
        onClick={() => {
          navigate(`/${hrefFor("lessons")}`, true);
        }}
      >
        {t({ fr: "Retour aux leçons", en: "Back to lessons" })}
      </Button>
    </section>
  );
}
