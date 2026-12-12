import { hrefFor } from "../../app/routes";
import { PageHeader } from "../../shared/ui/PageHeader";
import { LEGAL_DOCS, LEGAL_UPDATED, type LegalId } from "./content";
import { LEGAL_LINKS } from "./links";
import { useLocale, useT } from "../../shared/i18n";

/** Une page légale : conditions d'utilisation, de vente, confidentialité. */
export function LegalPage({ id }: { id: LegalId }) {
  const t = useT();
  const locale = useLocale();
  const doc = LEGAL_DOCS[id];
  return (
    <article lang="fr" className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader title={doc.title} description={doc.summary} />
      {locale === "en" && (
        <p
          lang="en"
          className="rounded-2xl border-2 border-info/50 bg-info/10 p-4 text-base text-text"
        >
          These legal texts are only available in French for now. The French
          version is the one that applies.
        </p>
      )}
      {doc.sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-3">
          <h2 className="text-xl font-black text-text">{section.title}</h2>
          {section.paragraphs.map((text) => (
            <p key={text} className="text-base leading-relaxed text-text">
              {text}
            </p>
          ))}
          {section.list && (
            <ul className="flex list-disc flex-col gap-2 pl-6 text-base leading-relaxed text-text">
              {section.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <footer className="flex flex-col gap-3 border-t-2 border-border pt-6 text-sm text-subtle">
        <p>Dernière mise à jour : {LEGAL_UPDATED}.</p>
        <nav
          aria-label={t({ fr: "Autres textes", en: "Other texts" })}
          className="flex flex-wrap gap-x-4 gap-y-2"
        >
          {LEGAL_LINKS.filter((link) => link.id !== id).map((link) => (
            <a
              key={link.id}
              href={hrefFor(link.route)}
              className="font-bold text-info-ink underline-offset-4 hover:underline"
            >
              {t(link.label)}
            </a>
          ))}
        </nav>
      </footer>
    </article>
  );
}
