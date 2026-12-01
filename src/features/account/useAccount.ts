import { useCallback, useEffect, useState } from "react";
import { hrefFor, navigate } from "../../app/routes";
import { accountConfig } from "./config";
import {
  clearAuthCallback,
  hasStoredSession,
  loadClient,
  readAuthCallback,
} from "./client";
import { explainAuthError, type AuthResult } from "./auth";
import { cleanName, profileFromUser, type Profile } from "./profile";

export type AccountState =
  /** Comptes non configurés pour cette version de l'app. */
  | { status: "disabled" }
  /** Lecture de la session enregistrée. */
  | { status: "loading" }
  /** `error` : retour d'un lien de connexion qui n'a pas fonctionné. */
  | { status: "signedOut"; error?: string }
  | ({ status: "signedIn"; email: string; userId: string } & Profile);

/** Le client doit être chargé : session existante ou retour d'un lien. */
function needsClient(): boolean {
  return (
    accountConfig !== null &&
    (hasStoredSession() || readAuthCallback() !== null)
  );
}

function initialState(): AccountState {
  if (!accountConfig) return { status: "disabled" };
  return needsClient() ? { status: "loading" } : { status: "signedOut" };
}

/** Adresse où ramènent les liens des e-mails (confirmation, mot de passe). */
function redirectUrl(): string {
  return `${window.location.origin}/`;
}

function failure(error: unknown): AuthResult {
  return { status: "error", ...explainAuthError(error) };
}

/**
 * Compte de l'utilisateur : e-mail et mot de passe (Supabase Auth). Les liens
 * reçus par e-mail (confirmation de l'adresse, réinitialisation du mot de
 * passe) ramènent sur l'app, qui ouvre le profil.
 */
export function useAccount() {
  const [state, setState] = useState<AccountState>(initialState);
  // Le client n'est chargé que si une session existe déjà, au retour d'un
  // lien, ou dès que l'utilisateur agit sur son compte.
  const [watching, setWatching] = useState(needsClient);
  // Arrivée par un lien « mot de passe oublié » : choisir le nouveau.
  const [recovery, setRecovery] = useState(
    () => readAuthCallback()?.recovery === true,
  );

  useEffect(() => {
    if (!watching) return;
    // Lu via une fonction : la valeur peut changer pendant les `await`.
    let alive = true;
    const isAlive = () => alive;
    let unsubscribe: (() => void) | undefined;
    const callback = readAuthCallback();
    void loadClient().then(async (client) => {
      if (!isAlive()) return;
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY") setRecovery(true);
        setState(
          session?.user.email
            ? {
                status: "signedIn",
                email: session.user.email,
                userId: session.user.id,
                ...profileFromUser(session.user),
              }
            : { status: "signedOut" },
        );
      });
      unsubscribe = () => {
        data.subscription.unsubscribe();
      };
      if (!callback) return;
      // Attend la lecture du lien, nettoie l'adresse, puis ouvre le profil :
      // connecté, ou avec l'explication de l'échec.
      const { data: current, error } = await client.auth.getSession();
      clearAuthCallback();
      if (!isAlive()) return;
      navigate(hrefFor("profile"), true);
      const problem = callback.error ?? error?.message;
      if (!current.session) {
        setRecovery(false);
        if (problem) {
          setState({
            status: "signedOut",
            error: explainAuthError(new Error(problem)).message,
          });
        }
      }
    });
    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, [watching]);

  /** Crée le compte ; un e-mail demande ensuite de confirmer l'adresse. */
  const signUp = useCallback(
    async (
      name: string,
      email: string,
      password: string,
    ): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        setWatching(true);
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: cleanName(name) },
            emailRedirectTo: redirectUrl(),
          },
        });
        if (error) return failure(error);
        // Adresse déjà inscrite : Supabase ne le dit pas directement (pour
        // ne pas révéler les comptes), mais l'utilisateur n'a aucune identité.
        if (data.user?.identities?.length === 0) {
          return failure(new Error("User already registered"));
        }
        return data.session ? { status: "signedIn" } : { status: "checkEmail" };
      } catch (error) {
        return failure(error);
      }
    },
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        setWatching(true);
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        return error ? failure(error) : { status: "signedIn" };
      } catch (error) {
        return failure(error);
      }
    },
    [],
  );

  /** Renvoie l'e-mail de confirmation de l'adresse. */
  const resendConfirmation = useCallback(
    async (email: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        const { error } = await client.auth.resend({
          type: "signup",
          email: email.trim(),
          options: { emailRedirectTo: redirectUrl() },
        });
        return error ? failure(error) : { status: "checkEmail" };
      } catch (error) {
        return failure(error);
      }
    },
    [],
  );

  /** Envoie le lien pour choisir un nouveau mot de passe. */
  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        setWatching(true);
        const { error } = await client.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: redirectUrl() },
        );
        return error ? failure(error) : { status: "checkEmail" };
      } catch (error) {
        return failure(error);
      }
    },
    [],
  );

  /**
   * Nouveau mot de passe. Hors réinitialisation, l'actuel est vérifié
   * d'abord (comme sur les grands services).
   */
  const changePassword = useCallback(
    async (password: string, current?: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        if (current !== undefined) {
          const { data } = await client.auth.getSession();
          const email = data.session?.user.email;
          if (!email) return failure(new Error("no session"));
          const { error } = await client.auth.signInWithPassword({
            email,
            password: current,
          });
          if (error) {
            return /invalid login credentials/i.test(error.message)
              ? { status: "error", message: "Mot de passe actuel incorrect." }
              : failure(error);
          }
        }
        const { error } = await client.auth.updateUser({ password });
        if (error) return failure(error);
        setRecovery(false);
        return { status: "signedIn" };
      } catch (error) {
        return failure(error);
      }
    },
    [],
  );

  const cancelRecovery = useCallback(() => {
    setRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    try {
      const client = await loadClient();
      // « local » : se déconnecte de cet appareil seulement.
      await client.auth.signOut({ scope: "local" });
    } finally {
      setRecovery(false);
      setState({ status: "signedOut" });
    }
  }, []);

  return {
    state,
    recovery,
    signUp,
    signIn,
    resendConfirmation,
    requestPasswordReset,
    changePassword,
    cancelRecovery,
    signOut,
  };
}
