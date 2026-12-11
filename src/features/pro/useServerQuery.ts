import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadClient } from "../account/client";
import { ProUnavailableError } from "./errors";

export type QueryView<T> =
  | { status: "signedOut" }
  | { status: "loading" }
  /** Script SQL pas encore lancé sur le serveur. */
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; value: T };

/**
 * Lit une donnée du compte connecté sur le serveur. `refresh` la relit ;
 * l'ancienne valeur reste affichée pendant la lecture. `query` doit être
 * stable (fonction du module).
 */
export function useServerQuery<T>(
  userId: string | null,
  query: (client: SupabaseClient, userId: string) => Promise<T>,
): { view: QueryView<T>; refresh: () => void } {
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<{
    userId: string;
    view: QueryView<T>;
  } | null>(null);

  useEffect(() => {
    if (userId === null) return;
    let alive = true;
    // Lu via une fonction : la valeur change pendant les `await`.
    const isAlive = () => alive;
    void (async () => {
      let view: QueryView<T>;
      try {
        const client = await loadClient();
        view = { status: "ready", value: await query(client, userId) };
      } catch (error) {
        view =
          error instanceof ProUnavailableError
            ? { status: "unavailable" }
            : { status: "error" };
      }
      if (isAlive()) setLoaded({ userId, view });
    })();
    return () => {
      alive = false;
    };
  }, [userId, version, query]);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  if (userId === null) return { view: { status: "signedOut" }, refresh };
  if (loaded?.userId !== userId)
    return { view: { status: "loading" }, refresh };
  return { view: loaded.view, refresh };
}
