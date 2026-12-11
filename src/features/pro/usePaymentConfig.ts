import { fetchPaymentConfig, type PaymentConfig } from "./api";
import { useServerQuery, type QueryView } from "./useServerQuery";

export type PaymentView = QueryView<PaymentConfig>;

/** Paiement ouvert ou non, pour le compte connecté. */
export function usePaymentConfig(userId: string | null) {
  return useServerQuery(userId, fetchPaymentConfig);
}
