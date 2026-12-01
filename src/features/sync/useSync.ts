import { useEffect } from "react";
import { loadClient } from "../account/client";

/**
 * Synchronise les données tant qu'un compte est connecté. Le code de
 * synchronisation n'est téléchargé qu'à ce moment-là, avec le client.
 */
export function useSync(userId: string | null): void {
  useEffect(() => {
    if (userId === null) return;
    let stop: (() => void) | undefined;
    let alive = true;
    const isAlive = () => alive;
    void Promise.all([
      loadClient(),
      import("./scheduler"),
      import("./supabaseRemote"),
    ]).then(([client, { startSync }, { supabaseRemote }]) => {
      if (isAlive()) stop = startSync(supabaseRemote(client, userId), userId);
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, [userId]);
}
