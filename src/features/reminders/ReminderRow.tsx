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
import { useT, type Text } from "../../shared/i18n";

const ICON = 22;

const BLOCKED: Partial<Record<NotificationSupport, Text>> = {
  unsupported: {
    fr: "Ce navigateur n'affiche pas de notifications. Sur iPhone, ajoute d'abord frappe à l'écran d'accueil.",
    en: "This browser does not show notifications. On iPhone, first add frappe to the home screen.",
  },
  denied: {
    fr: "Notifications bloquées : autorise-les pour ce site dans les réglages du navigateur.",
    en: "Notifications blocked: allow them for this site in the browser settings.",
  },
};

/** Réglage « Rappel quotidien » : interrupteur, heure et essai. */
export function ReminderRow() {
  const settings = useReminderSettings();
  const t = useT();
  const [support, setSupport] = useState(notificationSupport);
  const timeId = useId();
  const on = settings.enabled && support === "granted";
  const blocked = BLOCKED[support];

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
      title={t({ fr: "Rappel quotidien", en: "Daily reminder" })}
      detail={t(
        blocked ??
          (on
            ? {
                fr: `Chaque jour à ${formatTime(settings.time)}, si ton objectif n'est pas encore atteint.`,
                en: `Every day at ${formatTime(settings.time, "en")}, if your goal is not reached yet.`,
              }
            : {
                fr: "Une notification quand ta série risque de s'arrêter.",
                en: "A notification when your streak is about to end.",
              }),
      )}
      control={
        BLOCKED[support] ? null : (
          <Switch
            checked={on}
            onChange={() => {
              void toggle();
            }}
            label={t({ fr: "Rappel quotidien", en: "Daily reminder" })}
          />
        )
      }
    >
      {on && (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={timeId} className="text-sm font-extrabold text-text">
            {t({ fr: "Heure", en: "Time" })}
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
                title: t({
                  fr: "C'est l'heure de taper !",
                  en: "Time to type!",
                }),
                body: t({
                  fr: "Voici à quoi ressemblera ton rappel.",
                  en: "This is what your reminder will look like.",
                }),
              });
            }}
          >
            {t({ fr: "Essayer", en: "Try it" })}
          </Button>
          <p className="w-full text-sm text-subtle">
            {t({
              fr: "Le rappel arrive quand frappe est ouverte en arrière-plan, ou installée sur Chrome, Edge ou Android.",
              en: "The reminder arrives when frappe is open in the background, or installed on Chrome, Edge or Android.",
            })}
          </p>
        </div>
      )}
    </ListRow>
  );
}
