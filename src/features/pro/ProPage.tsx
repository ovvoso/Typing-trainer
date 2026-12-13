import { useState } from "react";
import {
  Award,
  BrainCircuit,
  Briefcase,
  Shirt,
  ChartColumn,
  ClipboardList,
  Check,
  Crown,
  Flame,
  Sparkles,
  Users,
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
  countryName,
  countryOf,
  countryPreference,
  formatPrice,
  loadCountry,
  PRICES,
  yearlySaving,
  type Currency,
} from "./pricing";
import {
  CLASS_LIMITS,
  CLASS_OFFER_IDS,
  classPlanName,
  isClassPlanActive,
  isProActive,
  NO_PRO,
  OFFER_IDS,
  offerAction,
  OFFERS,
  planName,
  type Offer,
  type OfferAction,
  type OfferId,
  type PlanOffer,
} from "./pro";
import { PromoForm } from "./PromoForm";
import { usePaymentConfig } from "./usePaymentConfig";
import type { ProView } from "./usePro";
import {
  INTL_LOCALES,
  useLocale,
  useT,
  type Locale,
  type Text,
} from "../../shared/i18n";

/** Ce que Pro ajoute. `soon` : pas encore disponible. */
const FEATURES: readonly { Icon: LucideIcon; text: Text; soon?: true }[] = [
  {
    Icon: Award,
    text: {
      fr: "Tous tes certificats à télécharger, partager, imprimer",
      en: "All your certificates to download, share, print",
    },
  },
  {
    Icon: BrainCircuit,
    text: {
      fr: "Révision ciblée : tes mots ratés et tes touches faibles",
      en: "Targeted review: your missed words and weak keys",
    },
  },
  {
    Icon: Crown,
    text: {
      fr: "Défis légendaires pour couronner chaque chapitre",
      en: "Legendary challenges to crown each chapter",
    },
  },
  {
    Icon: ChartColumn,
    text: {
      fr: "Statistiques avancées : mois par mois, chaque touche, export",
      en: "Advanced stats: month by month, every key, export",
    },
  },
  {
    Icon: Flame,
    text: {
      fr: "Gel de série : un jour manqué par semaine ne casse rien",
      en: "Streak freeze: one missed day a week breaks nothing",
    },
  },
  {
    Icon: Sparkles,
    text: {
      fr: "Coach Clac : bilan sur 14 aspects et séance du jour",
      en: "Coach Clac: 14-point review and daily session",
    },
  },
  {
    Icon: Briefcase,
    text: {
      fr: "Parcours métiers : secrétariat, code, saisie…",
      en: "Job tracks: office, code, data entry…",
    },
  },
  {
    Icon: Shirt,
    text: {
      fr: "Garde-robe de Clac : couronne, casque, foulard en wax…",
      en: "Clac's wardrobe: crown, headset, wax scarf…",
    },
  },
];

/** Ce que l'offre Classe donne au formateur. */
const CLASS_FEATURES: readonly { Icon: LucideIcon; text: Text }[] = [
  {
    Icon: Users,
    text: {
      fr: `${String(CLASS_LIMITS.classes)} classes de ${String(CLASS_LIMITS.studentsPerClass)} élèves, invités par code ou par lien`,
      en: `${String(CLASS_LIMITS.classes)} classes of ${String(CLASS_LIMITS.studentsPerClass)} students, invited by code or link`,
    },
  },
  {
    Icon: Crown,
    text: {
      fr: "frappe Pro inclus pour toi et pour tes élèves",
      en: "frappe Pro included for you and your students",
    },
  },
  {
    Icon: ChartColumn,
    text: {
      fr: "Les progrès de chaque élève, jour après jour, et l'export CSV",
      en: "Each student's progress, day by day, and CSV export",
    },
  },
  {
    Icon: ClipboardList,
    text: {
      fr: "Des devoirs : une leçon ou une vitesse à atteindre",
      en: "Homework: a lesson or a speed to reach",
    },
  },
];

/** Ce qui reste gratuit, pour tout le monde. */
const FREE: readonly Text[] = [
  { fr: "Toutes les leçons et l'entraînement", en: "All lessons and practice" },
  {
    fr: "Le test certifié et ton résultat",
    en: "The certified test and your result",
  },
  {
    fr: "Les ligues, les badges, les quêtes et les séries",
    en: "Leagues, badges, quests and streaks",
  },
  { fr: "Les statistiques", en: "Statistics" },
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
  const t = useT();
  const locale = useLocale();
  const userId = account.status === "signedIn" ? account.userId : null;
  const { view, refresh } = pro;
  const payment = usePaymentConfig(userId);
  const [now] = useState(Date.now);
  const [countryCode, setCountryCode] = useState(loadCountry);
  const [checkout, setCheckout] = useState<OfferId | null>(null);
  const country = countryOf(countryCode);
  const open = payment.view.status === "ready" && canPay(payment.view.value);
  const status = view.status === "ready" ? view.value : NO_PRO;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="frappe Pro"
        description={t({
          fr: "Apprendre reste gratuit. Pro débloque tes certificats et des outils pour progresser plus vite.",
          en: "Learning stays free. Pro unlocks your certificates and tools to improve faster.",
        })}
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
              {t({ fr: "Les offres", en: "Plans" })}
            </h2>
            <label className="flex items-center gap-2 text-sm font-bold text-subtle">
              {t({ fr: "Prix pour", en: "Prices for" })}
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
                    {countryName(c, locale)}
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
                    : offerAction(status, offer, now)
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
          <ClassOffers
            currency={country.currency}
            actionOf={(offer) => offerAction(status, offer, now)}
            onChoose={
              open
                ? (offer) => {
                    setCheckout(offer);
                  }
                : null
            }
          />
          <p className="text-sm text-subtle">
            {payment.view.status === "ready" &&
            payment.view.value.mode === "test" &&
            payment.view.value.tester
              ? t({
                  fr: "Mode test : les paiements sont simulés, aucun montant n'est prélevé.",
                  en: "Test mode: payments are simulated, no money is taken.",
                })
              : t({
                  fr: "Paiement par mobile money ou carte bientôt disponible. Aucun montant n'est encore prélevé.",
                  en: "Payment by mobile money or card coming soon. No money is taken yet.",
                })}
          </p>
        </section>
      )}

      <Card
        title={t({ fr: "Avec Pro", en: "With Pro" })}
        icon={<Crown size={22} aria-hidden="true" />}
      >
        <ul className="flex flex-col gap-3">
          {FEATURES.map(({ Icon, text, soon }) => (
            <li
              key={text.fr}
              className="flex items-center gap-3 text-base text-text"
            >
              <Icon
                size={22}
                aria-hidden="true"
                className="shrink-0 text-accent-ink"
              />
              <span className="flex-1">{t(text)}</span>
              {soon && (
                <span className="rounded-full bg-border/60 px-2.5 py-0.5 text-xs font-extrabold text-subtle uppercase">
                  {t({ fr: "Bientôt", en: "Soon" })}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t({ fr: "Toujours gratuit", en: "Always free" })}>
        <ul className="flex flex-col gap-2">
          {FREE.map((text) => (
            <li
              key={text.fr}
              className="flex items-center gap-3 text-base text-text"
            >
              <Check
                size={20}
                aria-hidden="true"
                className="shrink-0 text-success"
              />
              {t(text)}
            </li>
          ))}
        </ul>
      </Card>

      {account.status === "signedIn" && view.status === "ready" && (
        <Card
          title={t({ fr: "Un code promo ?", en: "A promo code?" })}
          description={t({
            fr: "Un ami ou ton école t'a donné un code : il débloque Pro pour quelques jours. Un code « certificat » se saisit sous ton certificat.",
            en: "A friend or your school gave you a code: it unlocks Pro for a few days. A “certificate” code goes under your certificate.",
          })}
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
  const t = useT();
  if (account.status === "disabled") {
    return (
      <MascotSays mood="wave">
        {t({
          fr: "frappe Pro demande un compte, pas encore disponible dans cette version.",
          en: "frappe Pro needs an account, not available in this version yet.",
        })}
      </MascotSays>
    );
  }
  if (account.status !== "signedIn") {
    return (
      <div className="flex flex-col items-center gap-4">
        <MascotSays mood="wave">
          {t({
            fr: "Connecte-toi pour voir ton accès Pro et utiliser un code promo.",
            en: "Sign in to see your Pro access and use a promo code.",
          })}
        </MascotSays>
        <a
          href={hrefFor("signIn")}
          className="press flex min-h-13 w-full max-w-sm items-center justify-center rounded-2xl bg-accent px-6 text-base font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          {t({ fr: "Se connecter", en: "Sign in" })}
        </a>
      </div>
    );
  }
  if (view.status === "ready" && isClassPlanActive(view.value, now)) {
    const { classPlan, classUntil } = view.value;
    return (
      <MascotSays mood="cheer">
        {t({
          fr: `${classPlanName(classPlan).fr} actif jusqu'au ${longDate(classUntil ?? now, "fr")}. frappe Pro est inclus pour toi et tes élèves.`,
          en: `${classPlanName(classPlan).en} active until ${longDate(classUntil ?? now, "en")}. frappe Pro is included for you and your students.`,
        })}
      </MascotSays>
    );
  }
  if (view.status === "ready" && isProActive(view.value, now)) {
    const until = view.value.proUntil ?? now;
    return (
      <MascotSays mood="cheer">
        {view.value.proSource === "teacher"
          ? t({
              fr: `frappe Pro t'est offert par ta classe jusqu'au ${longDate(until, "fr")}.`,
              en: `frappe Pro is offered by your class until ${longDate(until, "en")}.`,
            })
          : t({
              fr: `${planName(view.value.plan).fr} actif jusqu'au ${longDate(until, "fr")}. Merci d'être Pro !`,
              en: `${planName(view.value.plan).en} active until ${longDate(until, "en")}. Thanks for being Pro!`,
            })}
      </MascotSays>
    );
  }
  if (view.status === "unavailable") {
    return (
      <MascotSays mood="think">
        {t({
          fr: "frappe Pro n'est pas encore activé sur le serveur.",
          en: "frappe Pro is not enabled on the server yet.",
        })}
      </MascotSays>
    );
  }
  if (view.status === "error") {
    return (
      <p role="alert" className="text-base font-semibold text-error">
        {t({
          fr: "Impossible de lire ton accès Pro pour le moment. Recharge la page dans un instant.",
          en: "Could not read your Pro access right now. Reload the page in a moment.",
        })}
      </p>
    );
  }
  return null;
}

/** Offre Classe : ce qu'elle donne et ses deux formules. */
function ClassOffers({
  currency,
  actionOf,
  onChoose,
}: {
  currency: Currency;
  actionOf: (offer: PlanOffer) => OfferAction;
  /** `null` : paiement fermé. */
  onChoose: ((offer: PlanOffer) => void) | null;
}) {
  const t = useT();
  return (
    <section
      aria-labelledby="class-offers"
      className="mt-4 flex flex-col gap-4 rounded-3xl border-2 border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="class-offers" className="text-xl font-black text-text">
          {t({ fr: "Offre Classe", en: "Class plan" })}
        </h2>
        <p className="text-base text-subtle">
          {t({
            fr: "Pour les enseignants, écoles, centres de formation et cybercafés.",
            en: "For teachers, schools, training centers and cybercafés.",
          })}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {CLASS_FEATURES.map(({ Icon, text }) => (
          <li
            key={text.fr}
            className="flex items-center gap-3 text-base text-text"
          >
            <Icon
              size={22}
              aria-hidden="true"
              className="shrink-0 text-accent-ink"
            />
            {t(text)}
          </li>
        ))}
      </ul>
      <div className="grid gap-4 sm:grid-cols-2">
        {CLASS_OFFER_IDS.map((offer) => (
          <OfferCard
            key={offer}
            offer={OFFERS[offer]}
            currency={currency}
            action={actionOf(offer)}
            onChoose={
              onChoose
                ? () => {
                    onChoose(offer);
                  }
                : null
            }
          />
        ))}
      </div>
      <p className="text-sm text-subtle">
        {t({
          fr: "Un établissement avec plus de classes ? Une offre sur devis arrive bientôt.",
          en: "A school with more classes? A custom quote is coming soon.",
        })}
      </p>
    </section>
  );
}

/** Libellé du bouton d'une offre, selon l'abonnement en cours. */
const ACTION_LABELS: Readonly<Record<OfferAction, Text>> = {
  buy: { fr: "Choisir", en: "Choose" },
  renew: { fr: "Renouveler", en: "Renew" },
  upgrade: { fr: "Passer à l'annuel", en: "Switch to yearly" },
  current: { fr: "Ton offre", en: "Your plan" },
  included: { fr: "Inclus", en: "Included" },
};

function longDate(time: number, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    dateStyle: "long",
  }).format(time);
}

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
  const t = useT();
  const locale = useLocale();
  const highlight = offer.id === "yearly" || offer.id === "class_yearly";
  const saving = yearlySaving(
    currency,
    offer.id === "class_yearly" ? "class" : "pro",
  );
  return (
    <section
      aria-labelledby={`offer-${offer.id}`}
      className={`flex flex-col gap-3 rounded-3xl border-2 p-5 ${highlight ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
    >
      <h3 id={`offer-${offer.id}`} className="text-lg font-black text-text">
        {t(offer.name)}
      </h3>
      <p className="flex flex-col">
        <span className="text-2xl font-black text-text">
          {formatPrice(PRICES[currency][offer.id], currency, locale)}
        </span>
        <span className="text-sm text-subtle">{t(offer.period)}</span>
      </p>
      {highlight && saving > 0 && (
        <p className="text-sm font-extrabold text-accent-ink">
          {t({
            fr: `${String(saving)} % d'économie`,
            en: `Save ${String(saving)}%`,
          })}
        </p>
      )}
      {offer.id === "certificate" ? (
        <p className="mt-auto text-sm text-subtle">
          {t({
            fr: "À débloquer sous ton certificat, après le test.",
            en: "Unlock it under your certificate, after the test.",
          })}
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
  const t = useT();
  if (action === "current" || action === "included") {
    return (
      <p className="mt-auto flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-accent/15 text-sm font-extrabold text-accent-ink uppercase">
        <Crown size={18} aria-hidden="true" />
        {t(ACTION_LABELS[action])}
      </p>
    );
  }
  const label = t(
    onChoose ? ACTION_LABELS[action ?? "buy"] : { fr: "Bientôt", en: "Soon" },
  );
  return (
    <Button
      block
      disabled={!onChoose}
      onClick={onChoose ?? undefined}
      className="mt-auto"
      aria-label={onChoose ? `${label} (${t(offer.name)})` : undefined}
    >
      {label}
    </Button>
  );
}
