import { useState } from "react";
import { Card } from "../../shared/ui/Card";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Switch } from "../../shared/ui/Switch";
import { AccountCard } from "../account/AccountCard";
import type { useAccount } from "../account/useAccount";
import { GoalChoices } from "../goals/DailyGoal";
import type { GoalMinutes } from "../goals/daily";
import { useInstallPrompt } from "../pwa/useInstallPrompt";
import { ThemeGrid } from "./ThemeGrid";
import type { Theme } from "./themes";

interface Props {
  account: ReturnType<typeof useAccount>;
  theme: Theme;
  onSelectTheme: (id: string) => void;
  sound: boolean;
  onToggleSound: () => void;
  goalMinutes: GoalMinutes;
  onSetGoal: (minutes: GoalMinutes) => void;
  hasHistory: boolean;
  onResetHistory: () => void;
  hasHeatmap: boolean;
  onResetHeatmap: () => void;
}

export function SettingsPage({
  account,
  theme,
  onSelectTheme,
  sound,
  onToggleSound,
  goalMinutes,
  onSetGoal,
  hasHistory,
  onResetHistory,
  hasHeatmap,
  onResetHeatmap,
}: Props) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Réglages"
        description="Compte, apparence, objectif du jour, son et données."
      />

      <AccountCard {...account} />

      <Card
        title="Apparence"
        description="Les couleurs de toute l'application."
      >
        <ThemeGrid current={theme} onSelect={onSelectTheme} />
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card
          title="Objectif du jour"
          description="Temps de frappe à atteindre chaque jour pour faire grandir ta série."
        >
          <GoalChoices value={goalMinutes} onChange={onSetGoal} />
        </Card>

        <Card
          title="Son"
          description="Un clic discret à chaque frappe, plus grave en cas d'erreur."
        >
          <label className="flex items-center justify-between gap-4 text-sm text-subtle">
            Sons de frappe
            <Switch
              checked={sound}
              onChange={onToggleSound}
              label="Sons de frappe"
            />
          </label>
        </Card>
      </div>

      <InstallCard />

      <Card
        title="Données"
        description="Ces actions effacent définitivement les données concernées."
      >
        <DangerRow
          label="Historique des parties"
          detail="Courbe de progression, records et moyennes."
          disabled={!hasHistory}
          onClick={onResetHistory}
        />
        <DangerRow
          label="Carte des erreurs du clavier"
          detail="Utilisée par le mode « touches faibles »."
          disabled={!hasHeatmap}
          onClick={onResetHeatmap}
        />
      </Card>
    </div>
  );
}

function InstallCard() {
  const { state, install } = useInstallPrompt();
  return (
    <Card
      title="Application"
      description="Installe frappe sur cet appareil : sa propre fenêtre, son icône, et un fonctionnement sans connexion."
    >
      {state === "installed" && (
        <p className="text-sm text-accent">
          frappe est installée sur cet appareil.
        </p>
      )}
      {state === "available" && (
        <button
          onClick={() => {
            void install();
          }}
          className="w-fit rounded-md bg-accent px-4 py-2 text-sm text-bg transition-opacity hover:opacity-90"
        >
          Installer frappe
        </button>
      )}
      {state === "manual" && (
        <p className="text-sm text-subtle">
          Utilise le menu de ton navigateur : « Installer frappe » dans Chrome
          ou Edge, « Ajouter à l'écran d'accueil » sur iPhone et Android.
        </p>
      )}
    </Card>
  );
}

function DangerRow({
  label,
  detail,
  disabled,
  onClick,
}: {
  label: string;
  detail: string;
  disabled: boolean;
  onClick: () => void;
}) {
  // Deux clics pour effacer : la suppression est définitive.
  const [armed, setArmed] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-muted/50 pt-4 first-of-type:border-0 first-of-type:pt-0">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm text-text">{label}</span>
        <span className="text-xs text-subtle">{detail}</span>
      </div>
      <button
        onClick={() => {
          if (armed) {
            setArmed(false);
            onClick();
          } else {
            setArmed(true);
          }
        }}
        onBlur={() => {
          setArmed(false);
        }}
        disabled={disabled}
        className="rounded-md px-3 py-1.5 text-sm text-error ring-1 ring-error/50 transition-colors hover:bg-error hover:text-bg disabled:cursor-not-allowed disabled:text-muted disabled:ring-muted disabled:hover:bg-transparent"
      >
        {disabled
          ? "Rien à effacer"
          : armed
            ? "Confirmer l'effacement"
            : "Effacer"}
      </button>
    </div>
  );
}
