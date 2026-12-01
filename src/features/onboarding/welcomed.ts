import { createPreference } from "../../shared/storage";

/** L'écran d'accueil a déjà été passé sur cet appareil. */
export const welcomedPreference = createPreference(
  "welcomed",
  "false",
  (value): value is "true" | "false" => value === "true" || value === "false",
);
