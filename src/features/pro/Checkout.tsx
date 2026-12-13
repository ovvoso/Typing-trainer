import { useId, useState } from "react";
import { CircleCheck, CircleX, CreditCard, FlaskConical } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { hrefFor } from "../../app/routes";
import { INPUT, LABEL, LINK } from "../account/fields";
import { loadClient } from "../account/client";
import type { Certificate } from "../certificate/certificate";
import {
  createPayment,
  explainProError,
  simulatePayment,
  type Payment,
} from "./api";
import {
  COUNTRIES,
  countryName,
  countryOf,
  countryPreference,
  formatPrice,
  loadCountry,
  PRICES,
} from "./pricing";
import { OFFERS, type OfferId } from "./pro";
import { useLocale, useT, type Text } from "../../shared/i18n";

type Step =
  | { kind: "choose" }
  | { kind: "working" }
  /** Paiement simulé : le testeur choisit l'issue. */
  | { kind: "test"; payment: Payment }
  /** Prestataire réel pas encore branché. */
  | { kind: "live" }
  | { kind: "paid" }
  | { kind: "failed" };

/**
 * Paiement d'une offre : pays (donc devise et prix), puis paiement. En mode
 * test, l'issue est simulée par le serveur, sans argent.
 */
export function Checkout({
  offer,
  certificate,
  onPaid,
  onCancel,
}: {
  offer: OfferId;
  /** Le certificat à débloquer (offre « certificate »). */
  certificate: Certificate | null;
  onPaid: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const locale = useLocale();
  const t = useT();
  const [countryCode, setCountryCode] = useState(loadCountry);
  const [step, setStep] = useState<Step>({ kind: "choose" });
  const [error, setError] = useState<Text | null>(null);
  // Accord exprès : conditions de vente et accès immédiat (fin du droit de
  // rétractation pour un contenu numérique).
  const [agreed, setAgreed] = useState(false);
  const country = countryOf(countryCode);
  const price = formatPrice(
    PRICES[country.currency][offer],
    country.currency,
    locale,
  );

  const pay = async () => {
    setStep({ kind: "working" });
    setError(null);
    try {
      const client = await loadClient();
      const result = await createPayment(
        client,
        offer,
        country.currency,
        country.code,
        certificate,
      );
      if (result.status === "already_unlocked") {
        setStep({ kind: "paid" });
      } else if (result.payment.test) {
        setStep({ kind: "test", payment: result.payment });
      } else {
        setStep({ kind: "live" });
      }
    } catch (e) {
      setError(explainProError(e));
      setStep({ kind: "choose" });
    }
  };

  const simulate = async (payment: Payment, success: boolean) => {
    setStep({ kind: "working" });
    setError(null);
    try {
      const client = await loadClient();
      const status = await simulatePayment(client, payment.id, success);
      setStep({ kind: status });
    } catch (e) {
      setError(explainProError(e));
      setStep({ kind: "test", payment });
    }
  };

  let body;
  switch (step.kind) {
    case "choose":
    case "working":
      body = (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-country`} className={LABEL}>
              {t({ fr: "Pays", en: "Country" })}
            </label>
            <select
              id={`${id}-country`}
              value={country.code}
              disabled={step.kind === "working"}
              onChange={(e) => {
                setCountryCode(e.target.value);
                countryPreference.save(e.target.value);
              }}
              className={INPUT}
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {countryName(c, locale)}
                </option>
              ))}
            </select>
          </div>
          <p className="flex items-baseline justify-between gap-3 text-base text-text">
            <span>
              {t(OFFERS[offer].name)} ({t(OFFERS[offer].period)})
            </span>
            <strong className="text-xl font-black">{price}</strong>
          </p>
          <p className="text-sm text-subtle">
            {t({
              fr: "Mobile money (Wave, Orange Money, MTN, Moov…) ou carte bancaire.",
              en: "Mobile money (Wave, Orange Money, MTN, Moov…) or bank card.",
            })}
          </p>
          <label className="flex items-start gap-3 text-sm text-text">
            <input
              type="checkbox"
              checked={agreed}
              disabled={step.kind === "working"}
              onChange={(e) => {
                setAgreed(e.target.checked);
              }}
              className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]"
            />
            <span>
              {t({ fr: "J'accepte les", en: "I accept the" })}{" "}
              <a
                href={hrefFor("sales")}
                target="_blank"
                rel="noopener"
                className={LINK}
              >
                {t({ fr: "conditions de vente", en: "terms of sale" })}
              </a>{" "}
              {t({
                fr: "et je demande l'accès immédiat, ce qui met fin à mon droit de rétractation.",
                en: "and I ask for immediate access, which ends my right of withdrawal.",
              })}
            </span>
          </label>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              variant="secondary"
              size="lg"
              block
              disabled={step.kind === "working"}
              onClick={onCancel}
            >
              {t({ fr: "Annuler", en: "Cancel" })}
            </Button>
            <Button
              size="lg"
              block
              disabled={step.kind === "working" || !agreed}
              onClick={() => void pay()}
              icon={<CreditCard size={20} aria-hidden="true" />}
            >
              {t({ fr: "Payer", en: "Pay" })} {price}
            </Button>
          </div>
        </>
      );
      break;
    case "test":
      body = (
        <>
          <p className="flex items-start gap-3 rounded-2xl border-2 border-info/50 bg-info/10 p-4 text-base text-text">
            <FlaskConical
              size={22}
              aria-hidden="true"
              className="shrink-0 text-info-ink"
            />
            <span>
              <strong>{t({ fr: "Mode test :", en: "Test mode:" })}</strong>{" "}
              {t({
                fr: "aucun argent n'est prélevé. Choisis l'issue du paiement de",
                en: "no money is taken. Choose the outcome of the payment of",
              })}{" "}
              {formatPrice(step.payment.amount, step.payment.currency, locale)}.
            </span>
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="secondary"
              size="lg"
              block
              onClick={() => void simulate(step.payment, false)}
            >
              {t({ fr: "Simuler un échec", en: "Simulate a failure" })}
            </Button>
            <Button
              size="lg"
              block
              onClick={() => void simulate(step.payment, true)}
            >
              {t({
                fr: "Simuler un paiement réussi",
                en: "Simulate a successful payment",
              })}
            </Button>
          </div>
        </>
      );
      break;
    case "live":
      body = (
        <p className="text-base text-subtle">
          {t({
            fr: "Le paiement en ligne arrive bientôt. Aucun montant n'a été prélevé.",
            en: "Online payment is coming soon. No money was taken.",
          })}
        </p>
      );
      break;
    case "paid":
      body = (
        <>
          <p
            role="status"
            className="flex items-center gap-3 text-base font-bold text-text"
          >
            <CircleCheck
              size={24}
              aria-hidden="true"
              className="shrink-0 text-success"
            />
            {offer === "certificate"
              ? t({
                  fr: "Paiement reçu : ton certificat est débloqué.",
                  en: "Payment received: your certificate is unlocked.",
                })
              : offer === "class_monthly" || offer === "class_yearly"
                ? t({
                    fr: "Paiement reçu : tu peux créer tes classes !",
                    en: "Payment received: you can create your classes!",
                  })
                : t({
                    fr: "Paiement reçu : bienvenue dans frappe Pro !",
                    en: "Payment received: welcome to frappe Pro!",
                  })}
          </p>
          <Button size="lg" block onClick={onPaid}>
            {t({ fr: "Continuer", en: "Continue" })}
          </Button>
        </>
      );
      break;
    case "failed":
      body = (
        <>
          <p
            role="status"
            className="flex items-center gap-3 text-base font-bold text-text"
          >
            <CircleX
              size={24}
              aria-hidden="true"
              className="shrink-0 text-error"
            />
            {t({
              fr: "Le paiement n'a pas abouti. Aucun montant n'a été prélevé.",
              en: "The payment did not go through. No money was taken.",
            })}
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" block onClick={onCancel}>
              {t({ fr: "Fermer", en: "Close" })}
            </Button>
            <Button
              size="lg"
              block
              onClick={() => {
                setStep({ kind: "choose" });
              }}
            >
              {t({ fr: "Réessayer", en: "Try again" })}
            </Button>
          </div>
        </>
      );
      break;
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex w-full flex-col gap-4 rounded-3xl border-2 border-accent bg-surface p-5 text-left sm:p-6"
    >
      <h2 id={`${id}-title`} className="text-xl font-black text-text">
        {t({ fr: "Paiement", en: "Payment" })}
      </h2>
      {body}
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(error)}
        </p>
      )}
    </section>
  );
}
