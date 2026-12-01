import { useId, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { IconTile } from "../../shared/ui/IconTile";
import { ListRow } from "../../shared/ui/List";
import { Switch } from "../../shared/ui/Switch";
import {
  notificationSupport,
  requestPermission,
  showReminder,
  type NotificationSupport,
} from "./notifications";
import {
  updateReminderSettings,
  useReminderSettings,
} from "./reminderSettings";
import { formatTime, isTime } from "./time";

const ICON = 22;

const BLOCKED: Partial<Record<NotificationSupport, string>> = {
  unsupported:
    "Ce navigateur n'affiche pas de notifications. Sur iPhone, ajoute d'abord frappe à l'écran d'accueil.",
  denied:
    "Notifications bloquées : autorise-les pour ce site dans les réglages du navigateur.",
};

/** Réglage « Rappel quotidien » : interrupteur, heure et essai. */
export function ReminderRow() {
  const settings = useReminderSettings();
  const [support, setSupport] = useState(notificationSupport);
  const timeId = useId();
  const on = settings.enabled && support === "granted";

  const toggle = async () => {
    if (on) {
      updateReminderSettings({ enabled: false });
      return;
    }
    const permission =
      support === "default" ? await requestPermission() : support;
    setSupport(permission);
    if (permission === "granted") updateReminderSettings({ enabled: true });
  };

  return (
    <ListRow
      icon={
        <IconTile color={BLOCKED[support] ? "bg-muted" : "bg-pink"}>
          {BLOCKED[support] ? <BellOff size={ICON} /> : <Bell size={ICON} />}
        </IconTile>
      }
      title="Rappel quotidien"
      detail={
        BLOCKED[support] ??
        (on
          ? `Chaque jour à ${formatTime(settings.time)}, si ton objectif n'est pas encore atteint.`
          : "Une notification quand ta série risque de s'arrêter.")
      }
      control={
        BLOCKED[support] ? null : (
          <Switch
            checked={on}
            onChange={() => {
              void toggle();
            }}
            label="Rappel quotidien"
          />
        )
      }
    >
      {on && (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={timeId} className="text-sm font-extrabold text-text">
            Heure
          </label>
          <input
            id={timeId}
            type="time"
            step={900}
            required
            value={settings.time}
            onChange={(e) => {
              if (isTime(e.target.value)) {
                updateReminderSettings({ time: e.target.value });
              }
            }}
            className="min-h-12 rounded-2xl border-2 border-border bg-bg px-4 text-lg font-bold text-text outline-none focus:border-accent"
          />
          <Button
            variant="secondary"
            onClick={() => {
              void showReminder({
                title: "C'est l'heure de taper !",
                body: "Voici à quoi ressemblera ton rappel.",
              });
            }}
          >
            Essayer
          </Button>
          <p className="w-full text-sm text-subtle">
            Le rappel arrive quand frappe est ouverte en arrière-plan, ou
            installée sur Chrome, Edge ou Android.
          </p>
        </div>
      )}
    </ListRow>
  );
}
