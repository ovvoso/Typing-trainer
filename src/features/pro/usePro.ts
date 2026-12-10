import { useCallback, useEffect, useState } from "react";
import { loadClient } from "../account/client";
import { fetchProStatus, ProUnavailableError } from "./api";
import type { ProStatus } from "./pro";

export type ProView =
  | { status: "signedOut" }
  | { status: "loading" }
  /** Script SQL de frappe Pro pas encore lancé sur le serveur. */
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; pro: ProStatus };

/**
 * Droits Pro du compte connecté, lus sur le serveur. `refresh` les relit
 * (après un code promo ou un déblocage) ; l'ancien état reste affiché
 * pendant la lecture.
 */
export function usePro(userId: string | null): {
  view: ProView;
  refresh: () => void;
} {
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<{
    userId: string;
    view: ProView;
  } | null>(null);

  useEffect(() => {
    if (userId === null) return;
    let alive = true;
    // Lu via une fonction : la valeur change pendant les `await`.
    const isAlive = () => alive;
    void (async () => {
      let view: ProView;
      try {
        const client = await loadClient();
        view = { status: "ready", pro: await fetchProStatus(client, userId) };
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
  }, [userId, version]);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  if (userId === null) return { view: { status: "signedOut" }, refresh };
  if (loaded?.userId !== userId)
    return { view: { status: "loading" }, refresh };
  return { view: loaded.view, refresh };
}
