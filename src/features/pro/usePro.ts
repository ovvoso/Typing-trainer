import { fetchPaymentConfig, fetchProStatus, type PaymentConfig } from "./api";
import type { ProStatus } from "./pro";
import { useServerQuery, type QueryView } from "./useServerQuery";

export type ProView = QueryView<ProStatus>;
export type PaymentView = QueryView<PaymentConfig>;

/** Droits Pro du compte connecté (abonnement, certificats débloqués). */
export function usePro(userId: string | null) {
  return useServerQuery(userId, fetchProStatus);
}

/** Paiement ouvert ou non, pour le compte connecté. */
export function usePaymentConfig(userId: string | null) {
  return useServerQuery(userId, fetchPaymentConfig);
}
