import { useState } from "react";
import { Crown, Lock, LogIn } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { loadClient } from "../account/client";
import type { AccountState } from "../account/useAccount";
import { canPay, explainProError, unlockCertificate } from "../pro/api";
import { Checkout } from "../pro/Checkout";
import { countryOf, formatPrice, loadCountry, PRICES } from "../pro/pricing";
import { isProActive } from "../pro/pro";
import { PromoForm } from "../pro/PromoForm";
import type { PaymentView } from "../pro/usePaymentConfig";
import type { ProView } from "../pro/usePro";
import type { Certificate } from "./certificate";
import { useLocale, useT, type Text } from "../../shared/i18n";

const LINK_BUTTON =
  "press flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl px-6 text-base font-extrabold tracking-wide uppercase";

/**
 * Certificat pas encore débloqué : l'obtenir avec Pro, un paiement ou un
 * code promo. Le serveur seul décide (voir supabase/migrations/…_pro.sql).
 */
export function CertificateUnlock({
  certificate,
  account,
  view,
  payment,
  onUnlocked,
}: {
  certificate: Certificate;
  account: AccountState;
  view: ProView;
  payment: PaymentView;
  onUnlocked: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [checkout, setCheckout] = useState(false);
  const [currency] = useState(() => countryOf(loadCountry()).currency);
  const price = formatPrice(PRICES[currency].certificate, currency, locale);
  const open = payment.status === "ready" && canPay(payment.value);
  const [error, setError] = useState<Text | null>(null);
  const [working, setWorking] = useState(false);
  const [now] = useState(Date.now);

  const unlockWithPro = async () => {
    setWorking(true);
    setError(null);
    try {
      const client = await loadClient();
      await unlockCertificate(client, certificate);
      onUnlocked();
    } catch (e) {
      setError(explainProError(e));
    } finally {
      setWorking(false);
    }
  };

  let body;
  if (account.status === "disabled") {
    body = (
      <p className="text-base text-subtle">
        {t({
          fr: "Le téléchargement du certificat demande un compte frappe, pas encore disponible dans cette version.",
          en: "Downloading the certificate needs a frappe account, not available in this version yet.",
        })}
      </p>
    );
  } else if (account.status !== "signedIn") {
    body = (
      <>
        <p className="text-base text-subtle">
          {t({
            fr: "Connecte-toi pour débloquer ton certificat. Il reste enregistré sur cet appareil : tu le retrouveras dans « Test certifié ».",
            en: "Sign in to unlock your certificate. It stays saved on this device: you will find it under “Certified test”.",
          })}
        </p>
        <a
          href={hrefFor("profile")}
          className={`${LINK_BUTTON} bg-accent text-on-accent [--press:color-mix(in_oklab,var(--color-accent),black_30%)]`}
        >
          <LogIn size={20} aria-hidden="true" />
          {t({ fr: "Se connecter", en: "Sign in" })}
        </a>
      </>
    );
  } else if (view.status === "loading") {
    body = (
      <p className="text-base text-subtle">
        {t({ fr: "Vérification de ton accès…", en: "Checking your access…" })}
      </p>
    );
  } else if (view.status === "unavailable") {
    body = (
      <p className="text-base text-subtle">
        {t({
          fr: "Le déblocage des certificats n'est pas encore activé sur le serveur.",
          en: "Certificate unlocking is not enabled on the server yet.",
        })}
      </p>
    );
  } else if (view.status === "error") {
    body = (
      <p role="alert" className="text-base font-semibold text-error">
        {t({
          fr: "Impossible de vérifier ton accès. Vérifie ta connexion et réessaie.",
          en: "Could not check your access. Check your connection and try again.",
        })}
      </p>
    );
  } else if (view.status === "ready" && isProActive(view.value, now)) {
    body = (
      <Button
        size="lg"
        block
        disabled={working}
        onClick={() => void unlockWithPro()}
        icon={<Crown size={20} aria-hidden="true" />}
      >
        {t({ fr: "Débloquer avec Pro", en: "Unlock with Pro" })}
      </Button>
    );
  } else if (checkout) {
    return (
      <Checkout
        offer="certificate"
        certificate={certificate}
        onPaid={onUnlocked}
        onCancel={() => {
          setCheckout(false);
        }}
      />
    );
  } else {
    body = (
      <>
        <p className="text-base text-subtle">
          {t({
            fr: "Télécharge, partage et imprime ton certificat pour",
            en: "Download, share and print your certificate for",
          })}{" "}
          <strong className="text-text">{price}</strong>
          {t({
            fr: ", ou débloque tous tes certificats avec frappe Pro.",
            en: ", or unlock all your certificates with frappe Pro.",
          })}
        </p>
        <Button
          size="lg"
          block
          disabled={!open}
          onClick={() => {
            setCheckout(true);
          }}
        >
          {open
            ? t({ fr: `Payer ${price}`, en: `Pay ${price}` })
            : t({ fr: `Payer ${price} (bientôt)`, en: `Pay ${price} (soon)` })}
        </Button>
        <a
          href={hrefFor("pro")}
          className={`${LINK_BUTTON} border-2 border-border bg-surface text-text`}
        >
          <Crown size={20} aria-hidden="true" />
          {t({ fr: "Découvrir frappe Pro", en: "Discover frappe Pro" })}
        </a>
        <PromoForm
          certificate={certificate}
          onRedeemed={() => {
            onUnlocked();
          }}
        />
      </>
    );
  }

  return (
    <section
      aria-labelledby="certificate-unlock"
      className="flex w-full flex-col gap-4 rounded-3xl border-2 border-border bg-surface p-5 text-left sm:p-6"
    >
      <h2
        id="certificate-unlock"
        className="flex items-center gap-2 text-xl font-black text-text"
      >
        <Lock size={22} aria-hidden="true" className="text-accent-ink" />
        {t({ fr: "Débloque ton certificat", en: "Unlock your certificate" })}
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
