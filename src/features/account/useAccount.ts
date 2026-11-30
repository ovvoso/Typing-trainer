import { useCallback, useEffect, useState } from "react";
import { accountConfig } from "./config";
import { hasStoredSession, loadClient } from "./client";

export type AccountState =
  /** Comptes non configurés pour cette version de l'app. */
  | { status: "disabled" }
  /** Lecture de la session enregistrée. */
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; email: string };

function initialState(): AccountState {
  if (!accountConfig) return { status: "disabled" };
  return hasStoredSession() ? { status: "loading" } : { status: "signedOut" };
}

/** Message d'erreur lisible pour l'utilisateur. */
function explain(error: unknown): string {
  if (!navigator.onLine) return "Pas de connexion internet.";
  const message = error instanceof Error ? error.message : "";
  if (/expired|invalid/i.test(message)) {
    return "Code incorrect ou expiré. Demande un nouveau code.";
  }
  if (/rate limit|too many/i.test(message)) {
    return "Trop de demandes. Réessaie dans quelques minutes.";
  }
  return "Une erreur est survenue. Réessaie.";
}

/**
 * Compte de l'utilisateur : connexion sans mot de passe, par un code reçu par
 * e-mail (fonctionne aussi dans l'app installée, contrairement à un lien).
 */
export function useAccount() {
  const [state, setState] = useState<AccountState>(initialState);
  // Le client n'est chargé que si une session existe déjà.
  const [watching, setWatching] = useState(
    () => accountConfig !== null && hasStoredSession(),
  );

  useEffect(() => {
    if (!watching) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void loadClient().then((client) => {
      if (!active) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        setState(
          session?.user.email
            ? { status: "signedIn", email: session.user.email }
            : { status: "signedOut" },
        );
      });
      unsubscribe = () => {
        data.subscription.unsubscribe();
      };
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [watching]);

  /** Envoie un code de connexion ; crée le compte s'il n'existe pas. */
  const sendCode = useCallback(
    async (email: string): Promise<string | null> => {
      try {
        const client = await loadClient();
        const { error } = await client.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: true },
        });
        if (error) return explain(error);
        setWatching(true);
        return null;
      } catch (error) {
        return explain(error);
      }
    },
    [],
  );

  const verifyCode = useCallback(
    async (email: string, code: string): Promise<string | null> => {
      try {
        const client = await loadClient();
        const { error } = await client.auth.verifyOtp({
          email: email.trim(),
          token: code.trim(),
          type: "email",
        });
        return error ? explain(error) : null;
      } catch (error) {
        return explain(error);
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      const client = await loadClient();
      // « local » : se déconnecte de cet appareil seulement.
      await client.auth.signOut({ scope: "local" });
    } finally {
      setState({ status: "signedOut" });
    }
  }, []);

  return { state, sendCode, verifyCode, signOut };
}
