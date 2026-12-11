import { useState } from "react";
import {
  Check,
  Download,
  Flame,
  Keyboard,
  Palette,
  Trash2,
  Volume2,
} from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { IconTile } from "../../shared/ui/IconTile";
import { List, ListRow } from "../../shared/ui/List";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Segmented } from "../../shared/ui/Segmented";
import { Switch } from "../../shared/ui/Switch";
import { ProfileLink } from "../account/AccountMenu";
import type { AccountState } from "../account/useAccount";
import { GoalChoices } from "../goals/DailyGoal";
import { LegalLinks } from "../legal/LegalLinks";
import { LAYOUTS, type Layout, type LayoutId } from "../keyboard/layout";
import type { GoalMinutes } from "../goals/daily";
import { useInstallPrompt } from "../pwa/useInstallPrompt";
import { ReminderRow } from "../reminders/ReminderRow";
import { ThemeGrid } from "./ThemeGrid";
import type { Theme } from "./themes";

interface Props {
  account: AccountState;
  theme: Theme;
  onSelectTheme: (id: string) => void;
  layout: Layout;
  onSelectLayout: (id: LayoutId) => void;
  sound: boolean;
  onToggleSound: () => void;
  goalMinutes: GoalMinutes;
  onSetGoal: (minutes: GoalMinutes) => void;
  hasHistory: boolean;
  onResetHistory: () => void;
  hasHeatmap: boolean;
  onResetHeatmap: () => void;
}

const ICON = 22;

const LAYOUT_DETAILS: Readonly<Record<LayoutId, string>> = {
  azerty: "Le clavier français classique.",
  bepo: "Le clavier français ergonomique : leçons et clavier virtuel adaptés.",
  qwerty:
    "QWERTY international : les accents s'obtiennent par touches mortes (' puis e = é).",
};

export function SettingsPage({
  account,
  theme,
  onSelectTheme,
  layout,
  onSelectLayout,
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
    <div className="flex flex-col gap-8">
      <PageHeader title="Réglages" />

      {account.status !== "disabled" && (
        <List label="Compte">
          <ProfileLink state={account} />
        </List>
      )}

      <List label="Apparence">
        <ListRow
          icon={
            <IconTile color="bg-purple">
              <Palette size={ICON} />
            </IconTile>
          }
          title="Thème"
          detail={theme.name}
        >
          <ThemeGrid current={theme} onSelect={onSelectTheme} />
        </ListRow>
      </List>

      <List label="Clavier">
        <ListRow
          icon={
            <IconTile color="bg-teal">
              <Keyboard size={ICON} />
            </IconTile>
          }
          title="Disposition du clavier"
          detail={LAYOUT_DETAILS[layout.id]}
        >
          <Segmented
            label="Disposition du clavier"
            value={layout.id}
            onChange={onSelectLayout}
            options={Object.values(LAYOUTS).map((l) => ({
              value: l.id,
              label: l.name,
            }))}
          />
        </ListRow>
      </List>

      <List label="Pratique">
        <ListRow
          icon={
            <IconTile color="bg-streak">
              <Flame size={ICON} />
            </IconTile>
          }
          title="Objectif du jour"
          detail="Minutes de frappe par jour pour garder ta série."
        >
          <GoalChoices value={goalMinutes} onChange={onSetGoal} />
        </ListRow>
        <ReminderRow />
        <ListRow
          icon={
            <IconTile color="bg-info">
              <Volume2 size={ICON} />
            </IconTile>
          }
          title="Sons de frappe"
          control={
            <Switch
              checked={sound}
              onChange={onToggleSound}
              label="Sons de frappe"
            />
          }
        />
      </List>

      <List label="Application">
        <InstallRow />
      </List>

      <List label="Données">
        <DangerRow
          title="Historique des parties"
          disabled={!hasHistory}
          onConfirm={onResetHistory}
        />
        <DangerRow
          title="Carte des erreurs du clavier"
          disabled={!hasHeatmap}
          onConfirm={onResetHeatmap}
        />
      </List>
      <LegalLinks />
    </div>
  );
}

function InstallRow() {
  const { state, install } = useInstallPrompt();
  return (
    <ListRow
      icon={
        <IconTile color="bg-success">
          <Keyboard size={ICON} />
        </IconTile>
      }
      title="Installer frappe"
      detail={
        state === "installed"
          ? "Installée sur cet appareil."
          : state === "manual"
            ? "Menu du navigateur, puis « Installer » ou « Sur l'écran d'accueil »."
            : "Sa propre fenêtre, et fonctionne hors ligne."
      }
      control={
        state === "installed" ? (
          <Check size={26} className="text-success" aria-label="Installée" />
        ) : state === "available" ? (
          <Button
            onClick={() => {
              void install();
            }}
            icon={<Download size={18} aria-hidden="true" />}
          >
            Installer
          </Button>
        ) : null
      }
    />
  );
}

function DangerRow({
  title,
  disabled,
  onConfirm,
}: {
  title: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  // Deux clics pour effacer : la suppression est définitive.
  const [armed, setArmed] = useState(false);
  return (
    <ListRow
      icon={
        <IconTile color={disabled ? "bg-muted" : "bg-error"}>
          <Trash2 size={ICON} />
        </IconTile>
      }
      title={title}
      detail={
        disabled ? "Rien à effacer." : armed ? "Définitif. Sûr ?" : undefined
      }
      control={
        <Button
          variant={armed ? "danger" : "secondary"}
          disabled={disabled}
          onClick={() => {
            if (armed) {
              setArmed(false);
              onConfirm();
            } else {
              setArmed(true);
            }
          }}
          onBlur={() => {
            setArmed(false);
          }}
        >
          {armed ? "Confirmer" : "Effacer"}
        </Button>
      }
    />
  );
}
