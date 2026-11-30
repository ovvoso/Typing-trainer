import type { SupabaseClient } from "@supabase/supabase-js";
import { rawStorage } from "../../shared/storage";
import { accountConfig, AUTH_STORAGE_KEY } from "./config";

let clientPromise: Promise<SupabaseClient> | null = null;

/**
 * Client Supabase, chargé à la demande : la bibliothèque n'est téléchargée
 * que si l'utilisateur se connecte (ou l'est déjà). Le premier écran reste
 * aussi léger qu'avant.
 */
export function loadClient(): Promise<SupabaseClient> {
  if (!accountConfig) {
    return Promise.reject(new Error("Comptes non configurés"));
  }
  const { url, publishableKey } = accountConfig;
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, publishableKey, {
      auth: {
        storage: rawStorage,
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        // Connexion par code : rien à lire dans l'adresse de la page.
        detectSessionInUrl: false,
      },
    }),
  );
  return clientPromise;
}

/** Une session a déjà été enregistrée sur cet appareil. */
export function hasStoredSession(): boolean {
  return rawStorage.getItem(AUTH_STORAGE_KEY) !== null;
}
