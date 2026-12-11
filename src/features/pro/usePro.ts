import type { ProStatus } from "./access";
import { fetchProStatus } from "./status";
import { useServerQuery, type QueryView } from "./useServerQuery";

export type ProView = QueryView<ProStatus>;

/** Droits Pro du compte connecté (abonnement, certificats débloqués). */
export function usePro(userId: string | null) {
  return useServerQuery(userId, fetchProStatus);
}
