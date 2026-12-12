import { hrefFor } from "../../app/routes";
import { LEGAL_LINKS } from "./links";
import { useT } from "../../shared/i18n";

/** Liens vers les trois textes légaux, en ligne. */
export function LegalLinks({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <nav
      aria-label={t({ fr: "Informations légales", en: "Legal information" })}
      className={`flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm ${className}`}
    >
      {LEGAL_LINKS.map((link) => (
        <a
          key={link.id}
          href={hrefFor(link.route)}
          className="font-bold text-subtle underline-offset-4 hover:text-text hover:underline"
        >
          {t(link.label)}
        </a>
      ))}
    </nav>
  );
}
