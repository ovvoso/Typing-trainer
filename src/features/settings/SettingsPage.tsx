import { useState } from "react";
import {
  Check,
  Download,
  Flame,
  Languages,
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
import {
  LOCALES,
  localeStore,
  useLocale,
  useT,
  type Locale,
  type Text,
} from "../../shared/i18n";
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

const LAYOUT_DETAILS: Readonly<Record<LayoutId, Text>> = {
  azerty: {
    fr: "Le clavier français classique.",
    en: "The classic French keyboard.",
  },
  bepo: {
    fr: "Le clavier français ergonomique : leçons et clavier virtuel adaptés.",
    en: "The ergonomic French keyboard: lessons and on-screen keyboard adapted.",
  },
  qwerty: {
    fr: "QWERTY international : les accents s'obtiennent par touches mortes (' puis e = é).",
    en: "US international QWERTY: accents use dead keys (' then e = é).",
  },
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
  const t = useT();
  const locale = useLocale();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={t({ fr: "Réglages", en: "Settings" })} />

      {account.status !== "disabled" && (
        <List label={t({ fr: "Compte", en: "Account" })}>
          <ProfileLink state={account} />
        </List>
      )}

      <List label={t({ fr: "Apparence", en: "Appearance" })}>
        <ListRow
          icon={
            <IconTile color="bg-info">
              <Languages size={ICON} />
            </IconTile>
          }
          title={t({ fr: "Langue", en: "Language" })}
          detail={t({
            fr: "Langue des menus et des pages.",
            en: "Language of menus and pages.",
          })}
        >
          <Segmented
            label={t({ fr: "Langue", en: "Language" })}
            value={locale}
            onChange={(value: Locale) => {
              localeStore.set(value);
            }}
            options={(Object.keys(LOCALES) as Locale[]).map((id) => ({
              value: id,
              label: LOCALES[id],
            }))}
          />
        </ListRow>
        <ListRow
          icon={
            <IconTile color="bg-purple">
              <Palette size={ICON} />
            </IconTile>
          }
          title={t({ fr: "Thème", en: "Theme" })}
          detail={theme.name}
        >
          <ThemeGrid current={theme} onSelect={onSelectTheme} />
        </ListRow>
      </List>

      <List label={t({ fr: "Clavier", en: "Keyboard" })}>
        <ListRow
          icon={
            <IconTile color="bg-teal">
              <Keyboard size={ICON} />
            </IconTile>
          }
          title={t({ fr: "Disposition du clavier", en: "Keyboard layout" })}
          detail={t(LAYOUT_DETAILS[layout.id])}
        >
          <Segmented
            label={t({ fr: "Disposition du clavier", en: "Keyboard layout" })}
            value={layout.id}
            onChange={onSelectLayout}
            options={Object.values(LAYOUTS).map((l) => ({
              value: l.id,
              label: l.name,
            }))}
          />
        </ListRow>
      </List>

      <List label={t({ fr: "Pratique", en: "Practice" })}>
        <ListRow
          icon={
            <IconTile color="bg-streak">
              <Flame size={ICON} />
            </IconTile>
          }
          title={t({ fr: "Objectif du jour", en: "Daily goal" })}
          detail={t({
            fr: "Minutes de frappe par jour pour garder ta série.",
            en: "Minutes of typing per day to keep your streak.",
          })}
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
          title={t({ fr: "Sons de frappe", en: "Typing sounds" })}
          control={
            <Switch
              checked={sound}
              onChange={onToggleSound}
              label={t({ fr: "Sons de frappe", en: "Typing sounds" })}
            />
          }
        />
      </List>

      <List label={t({ fr: "Application", en: "App" })}>
        <InstallRow />
      </List>

      <List label={t({ fr: "Données", en: "Data" })}>
        <DangerRow
          title={t({ fr: "Historique des parties", en: "Game history" })}
          disabled={!hasHistory}
          onConfirm={onResetHistory}
        />
        <DangerRow
          title={t({
            fr: "Carte des erreurs du clavier",
            en: "Keyboard error map",
          })}
          disabled={!hasHeatmap}
          onConfirm={onResetHeatmap}
        />
      </List>
      <LegalLinks />
    </div>
  );
}

function InstallRow() {
  const t = useT();
  const { state, install } = useInstallPrompt();
  return (
    <ListRow
      icon={
        <IconTile color="bg-success">
          <Keyboard size={ICON} />
        </IconTile>
      }
      title={t({ fr: "Installer frappe", en: "Install frappe" })}
      detail={
        state === "installed"
          ? t({
              fr: "Installée sur cet appareil.",
              en: "Installed on this device.",
            })
          : state === "manual"
            ? t({
                fr: "Menu du navigateur, puis « Installer » ou « Sur l'écran d'accueil ».",
                en: "Browser menu, then “Install” or “Add to Home Screen”.",
              })
            : t({
                fr: "Sa propre fenêtre, et fonctionne hors ligne.",
                en: "Its own window, and works offline.",
              })
      }
      control={
        state === "installed" ? (
          <Check
            size={26}
            className="text-success"
            aria-label={t({ fr: "Installée", en: "Installed" })}
          />
        ) : state === "available" ? (
          <Button
            onClick={() => {
              void install();
            }}
            icon={<Download size={18} aria-hidden="true" />}
          >
            {t({ fr: "Installer", en: "Install" })}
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
  const t = useT();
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
        disabled
          ? t({ fr: "Rien à effacer.", en: "Nothing to clear." })
          : armed
            ? t({ fr: "Définitif. Sûr ?", en: "Permanent. Sure?" })
            : undefined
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
          {armed
            ? t({ fr: "Confirmer", en: "Confirm" })
            : t({ fr: "Effacer", en: "Clear" })}
        </Button>
      }
    />
  );
}
