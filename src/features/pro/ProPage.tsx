import { useState } from "react";
import {
  Award,
  BrainCircuit,
  Briefcase,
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
import { MascotSays } from "../mascot/Mascot";
import {
  formatFcfa,
  isProActive,
  OFFERS,
  yearlySaving,
  type Offer,
} from "./pro";
import { PromoForm } from "./PromoForm";
import { usePro, type ProView } from "./usePro";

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
    soon: true,
  },
  {
    Icon: ChartColumn,
    text: "Statistiques avancées et progression détaillée",
    soon: true,
  },
  {
    Icon: Flame,
    text: "Protection de série : un jour manqué ne casse rien",
    soon: true,
  },
  {
    Icon: Sparkles,
    text: "Coach intelligent qui prépare ta séance du jour",
    soon: true,
  },
  {
    Icon: Briefcase,
    text: "Parcours métiers : secrétariat, code, saisie…",
    soon: true,
  },
];

/** Ce qui reste gratuit, pour tout le monde. */
const FREE = [
  "Toutes les leçons et l'entraînement",
  "Le test certifié et ton résultat",
  "Les ligues, les badges, les quêtes et les séries",
  "Les statistiques",
];

const monthly = OFFERS.find((o) => o.id === "monthly");
const yearly = OFFERS.find((o) => o.id === "yearly");
const SAVING =
  monthly && yearly ? yearlySaving(monthly.price, yearly.price) : 0;

/** Page frappe Pro : offres, état de l'abonnement, code promo. */
export function ProPage({ account }: { account: AccountState }) {
  const userId = account.status === "signedIn" ? account.userId : null;
  const { view, refresh } = usePro(userId);
  const [now] = useState(Date.now);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="frappe Pro"
        description="Apprendre reste gratuit. Pro débloque tes certificats et des outils pour progresser plus vite."
      />

      <Status account={account} view={view} now={now} />

      <div className="grid gap-4 sm:grid-cols-3">
        {OFFERS.map((offer) => (
          <OfferCard key={offer.id} offer={offer} />
        ))}
      </div>
      <p className="-mt-4 text-sm text-subtle">
        Paiement par mobile money ou carte bientôt disponible, d'abord en mode
        test. Aucun montant n'est encore prélevé.
      </p>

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
  if (view.status === "ready" && isProActive(view.pro, now)) {
    return (
      <MascotSays mood="cheer">
        Tu es Pro jusqu'au {DATE.format(view.pro.proUntil ?? now)}. Merci !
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

function OfferCard({ offer }: { offer: Offer }) {
  const highlight = offer.id === "yearly";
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
          {formatFcfa(offer.price)}
        </span>
        <span className="text-sm text-subtle">{offer.period}</span>
      </p>
      {highlight && SAVING > 0 && (
        <p className="text-sm font-extrabold text-accent-ink">
          {SAVING} % d'économie
        </p>
      )}
      <Button block disabled className="mt-auto">
        Bientôt
      </Button>
    </section>
  );
}
