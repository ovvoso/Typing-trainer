import type { Route } from "../../app/routes";
import type { LegalId } from "./content";
import type { Text } from "../../shared/i18n";

/** Liens vers les textes légaux (pied des pages, Réglages). */
export const LEGAL_LINKS: readonly {
  id: LegalId;
  route: Route & ("terms" | "sales" | "privacy");
  label: Text;
}[] = [
  {
    id: "terms",
    route: "terms",
    label: { fr: "Conditions d'utilisation", en: "Terms of use" },
  },
  {
    id: "sales",
    route: "sales",
    label: { fr: "Conditions de vente", en: "Terms of sale" },
  },
  {
    id: "privacy",
    route: "privacy",
    label: { fr: "Confidentialité", en: "Privacy" },
  },
];
