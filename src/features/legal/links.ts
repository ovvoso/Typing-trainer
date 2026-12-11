import type { Route } from "../../app/routes";
import type { LegalId } from "./content";

/** Liens vers les textes légaux (pied des pages, Réglages). */
export const LEGAL_LINKS: readonly {
  id: LegalId;
  route: Route & ("terms" | "sales" | "privacy");
  label: string;
}[] = [
  { id: "terms", route: "terms", label: "Conditions d'utilisation" },
  { id: "sales", route: "sales", label: "Conditions de vente" },
  { id: "privacy", route: "privacy", label: "Confidentialité" },
];
