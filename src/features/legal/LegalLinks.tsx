import { hrefFor } from "../../app/routes";
import { LEGAL_LINKS } from "./links";

/** Liens vers les trois textes légaux, en ligne. */
export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav
      aria-label="Informations légales"
      className={`flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm ${className}`}
    >
      {LEGAL_LINKS.map((link) => (
        <a
          key={link.id}
          href={hrefFor(link.route)}
          className="font-bold text-subtle underline-offset-4 hover:text-text hover:underline"
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}
