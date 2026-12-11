import { useState } from "react";
import {
  Award,
  BrainCircuit,
  Briefcase,
  Shirt,
  ChartColumn,
  Check,
  Crown,
  Flame,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { PageHeader } from "../../shared/ui/PageHeader";
import type { AccountState } from "../account/useAccount";
import { LegalLinks } from "../legal/LegalLinks";
import { MascotSays } from "../mascot/Mascot";
import { canPay } from "./api";
import { Checkout } from "./Checkout";
import {
  COUNTRIES,
  countryOf,
  countryPreference,
  formatPrice,
  loadCountry,
  PRICES,
  yearlySaving,
  type Currency,
} from "./pricing";
import {
  isProActive,
  NO_PRO,
  OFFER_IDS,
  offerAction,
  OFFERS,
  planName,
  type Offer,
  type OfferAction,
  type OfferId,
} from "./pro";
import { PromoForm } from "./PromoForm";
import { usePaymentConfig } from "./usePaymentConfig";
import type { ProView } from "./usePro";

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

/** Ce que Pro ajoute. `soon` : pas encore disponible. */
const FEATURES: readonly { Icon: LucideIcon; text: string; soon?: true }[] = [
  {
    Icon: Award,
    text: "Tous tes certificats à télécharger, partager, imprimer",
  },
  {
    Icon: BrainCircuit,
    text: "Révision ciblée : tes mots ratés et tes touches faibles",
  },
  {
    Icon: Crown,
    text: "Défis légendaires pour couronner chaque chapitre",
  },
  {
    Icon: ChartColumn,
    text: "Statistiques avancées : mois par mois, chaque touche, export",
  },
  {
    Icon: Flame,
    text: "Gel de série : un jour manqué par semaine ne casse rien",
  },
  {
    Icon: Sparkles,
    text: "Coach Clac : bilan sur 14 aspects et séance du jour",
  },
  {
    Icon: Briefcase,
    text: "Parcours métiers : secrétariat, code, saisie…",
  },
  {
    Icon: Shirt,
    text: "Garde-robe de Clac : couronne, casque, foulard en wax…",
  },
];

/** Ce qui reste gratuit, pour tout le monde. */
const FREE = [
  "Toutes les leçons et l'entraînement",
  "Le test certifié et ton résultat",
  "Les ligues, les badges, les quêtes et les séries",
  "Les statistiques",
];

/** Page frappe Pro : offres, état de l'abonnement, code promo. */
export function ProPage({
  account,
  pro,
}: {
  account: AccountState;
  /** Droits Pro du compte, lus par l'app (voir `usePro`). */
  pro: { view: ProView; refresh: () => void };
}) {
  const userId = account.status === "signedIn" ? account.userId : null;
  const { view, refresh } = pro;
  const payment = usePaymentConfig(userId);
  const [now] = useState(Date.now);
  const [countryCode, setCountryCode] = useState(loadCountry);
  const [checkout, setCheckout] = useState<OfferId | null>(null);
  const country = countryOf(countryCode);
  const open = payment.view.status === "ready" && canPay(payment.view.value);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="frappe Pro"
        description="Apprendre reste gratuit. Pro débloque tes certificats et des outils pour progresser plus vite."
      />

      <Status account={account} view={view} now={now} />

      {checkout ? (
        <Checkout
          key={checkout}
          offer={checkout}
          certificate={null}
          onPaid={() => {
            setCheckout(null);
            refresh();
          }}
          onCancel={() => {
            setCheckout(null);
            setCountryCode(loadCountry());
          }}
        />
      ) : (
        <section aria-labelledby="pro-offers" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="pro-offers" className="text-xl font-black text-text">
              Les offres
            </h2>
            <label className="flex items-center gap-2 text-sm font-bold text-subtle">
              Prix pour
              <select
                value={country.code}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  countryPreference.save(e.target.value);
                }}
                className="min-h-11 rounded-xl border-2 border-border bg-bg px-3 text-base text-text"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {OFFER_IDS.map((offer) => (
              <OfferCard
                key={offer}
                offer={OFFERS[offer]}
                currency={country.currency}
                action={
                  offer === "certificate"
                    ? null
                    : offerAction(
                        view.status === "ready" ? view.value : NO_PRO,
                        offer,
                        now,
                      )
                }
                onChoose={
                  open && offer !== "certificate"
                    ? () => {
                        setCheckout(offer);
                      }
                    : null
                }
              />
            ))}
          </div>
          <p className="text-sm text-subtle">
            {payment.view.status === "ready" &&
            payment.view.value.mode === "test" &&
            payment.view.value.tester
              ? "Mode test : les paiements sont simulés, aucun montant n'est prélevé."
              : "Paiement par mobile money ou carte bientôt disponible. Aucun montant n'est encore prélevé."}
          </p>
        </section>
      )}

      <Card title="Avec Pro" icon={<Crown size={22} aria-hidden="true" />}>
        <ul className="flex flex-col gap-3">
          {FEATURES.map(({ Icon, text, soon }) => (
            <li
              key={text}
              className="flex items-center gap-3 text-base text-text"
            >
              <Icon
                size={22}
                aria-hidden="true"
                className="shrink-0 text-accent-ink"
              />
              <span className="flex-1">{text}</span>
              {soon && (
                <span className="rounded-full bg-border/60 px-2.5 py-0.5 text-xs font-extrabold text-subtle uppercase">
                  Bientôt
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Toujours gratuit">
        <ul className="flex flex-col gap-2">
          {FREE.map((text) => (
            <li
              key={text}
              className="flex items-center gap-3 text-base text-text"
            >
              <Check
                size={20}
                aria-hidden="true"
                className="shrink-0 text-success"
              />
              {text}
            </li>
          ))}
        </ul>
      </Card>

      {account.status === "signedIn" && view.status === "ready" && (
        <Card
          title="Un code promo ?"
          description="Un ami ou ton école t'a donné un code : il débloque Pro pour quelques jours. Un code « certificat » se saisit sous ton certificat."
        >
          <PromoForm certificate={null} onRedeemed={refresh} />
        </Card>
      )}

      <LegalLinks />
    </div>
  );
}

function Status({
  account,
  view,
  now,
}: {
  account: AccountState;
  view: ProView;
  now: number;
}) {
  if (account.status === "disabled") {
    return (
      <MascotSays mood="wave">
        frappe Pro demande un compte, pas encore disponible dans cette version.
      </MascotSays>
    );
  }
  if (account.status !== "signedIn") {
    return (
      <div className="flex flex-col items-center gap-4">
        <MascotSays mood="wave">
          Connecte-toi pour voir ton accès Pro et utiliser un code promo.
        </MascotSays>
        <a
          href={hrefFor("profile")}
          className="press flex min-h-13 w-full max-w-sm items-center justify-center rounded-2xl bg-accent px-6 text-base font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          Se connecter
        </a>
      </div>
    );
  }
  if (view.status === "ready" && isProActive(view.value, now)) {
    return (
      <MascotSays mood="cheer">
        {planName(view.value.plan)} actif jusqu'au{" "}
        {DATE.format(view.value.proUntil ?? now)}. Merci d'être Pro !
      </MascotSays>
    );
  }
  if (view.status === "unavailable") {
    return (
      <MascotSays mood="think">
        frappe Pro n'est pas encore activé sur le serveur.
      </MascotSays>
    );
  }
  if (view.status === "error") {
    return (
      <p role="alert" className="text-base font-semibold text-error">
        Impossible de lire ton accès Pro. Vérifie ta connexion.
      </p>
    );
  }
  return null;
}

/** Libellé du bouton d'une offre, selon l'abonnement en cours. */
const ACTION_LABELS: Readonly<Record<OfferAction, string>> = {
  buy: "Choisir",
  renew: "Renouveler",
  upgrade: "Passer à l'annuel",
  current: "Ton offre",
  included: "Inclus",
};

function OfferCard({
  offer,
  currency,
  action,
  onChoose,
}: {
  offer: Offer;
  currency: Currency;
  /** `null` : offre « certificat », achetée sous le certificat. */
  action: OfferAction | null;
  /** `null` : paiement fermé, ou offre achetée ailleurs (certificat). */
  onChoose: (() => void) | null;
}) {
  const highlight = offer.id === "yearly";
  const saving = yearlySaving(currency);
  return (
    <section
      aria-labelledby={`offer-${offer.id}`}
      className={`flex flex-col gap-3 rounded-3xl border-2 p-5 ${highlight ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
    >
      <h2 id={`offer-${offer.id}`} className="text-lg font-black text-text">
        {offer.name}
      </h2>
      <p className="flex flex-col">
        <span className="text-2xl font-black text-text">
          {formatPrice(PRICES[currency][offer.id], currency)}
        </span>
        <span className="text-sm text-subtle">{offer.period}</span>
      </p>
      {highlight && saving > 0 && (
        <p className="text-sm font-extrabold text-accent-ink">
          {saving} % d'économie
        </p>
      )}
      {offer.id === "certificate" ? (
        <p className="mt-auto text-sm text-subtle">
          À débloquer sous ton certificat, après le test.
        </p>
      ) : (
        <OfferButton offer={offer} action={action} onChoose={onChoose} />
      )}
    </section>
  );
}

function OfferButton({
  offer,
  action,
  onChoose,
}: {
  offer: Offer;
  action: OfferAction | null;
  onChoose: (() => void) | null;
}) {
  if (action === "current" || action === "included") {
    return (
      <p className="mt-auto flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-accent/15 text-sm font-extrabold text-accent-ink uppercase">
        <Crown size={18} aria-hidden="true" />
        {ACTION_LABELS[action]}
      </p>
    );
  }
  const label = onChoose ? ACTION_LABELS[action ?? "buy"] : "Bientôt";
  return (
    <Button
      block
      disabled={!onChoose}
      onClick={onChoose ?? undefined}
      className="mt-auto"
      aria-label={onChoose ? `${label} (${offer.name})` : undefined}
    >
      {label}
    </Button>
  );
}
