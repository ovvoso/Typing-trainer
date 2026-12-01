import { REMINDER_TAG, type ReminderNotice } from "./reminders";

/**
 * Accès aux notifications du navigateur.
 * https://developer.mozilla.org/docs/Web/API/Notifications_API
 */

export type NotificationSupport = "unsupported" | NotificationPermission;

export function notificationSupport(): NotificationSupport {
  return typeof Notification === "undefined"
    ? "unsupported"
    : Notification.permission;
}

export async function requestPermission(): Promise<NotificationSupport> {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.requestPermission();
}

/**
 * Montre un rappel. Par le service worker quand il est là (obligatoire sur
 * Android, et le clic rouvre l'app), sinon directement.
 */
export async function showReminder(notice: ReminderNotice): Promise<void> {
  const options: NotificationOptions = {
    body: notice.body,
    tag: REMINDER_TAG,
    icon: "/pwa-192x192.png",
    badge: "/pwa-64x64.png",
  };
  const registration =
    "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration()
      : undefined;
  if (registration) {
    await registration.showNotification(notice.title, options);
    return;
  }
  const notification = new Notification(notice.title, options);
  notification.onclick = () => {
    window.focus();
    notification.close();
  };
}

/** Periodic Background Sync : absent des types DOM standard. */
interface PeriodicSyncManager {
  register: (tag: string, options: { minInterval: number }) => Promise<void>;
  unregister: (tag: string) => Promise<void>;
}

const HOUR_MS = 3_600_000;

/**
 * Demande au navigateur de réveiller le service worker de temps en temps,
 * pour un rappel même app fermée. Seuls Chrome, Edge et Android le font, pour
 * une app installée ; ailleurs, rien ne se passe.
 */
export async function syncInBackground(enabled: boolean): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration || !("periodicSync" in registration)) return;
  const periodicSync = registration.periodicSync as PeriodicSyncManager;
  if (!enabled) {
    await periodicSync.unregister(REMINDER_TAG);
    return;
  }
  // Nom de permission propre à Chromium, absent des types DOM.
  const descriptor = {
    name: "periodic-background-sync",
  } as unknown as PermissionDescriptor;
  const status = await navigator.permissions.query(descriptor);
  if (status.state === "granted") {
    await periodicSync.register(REMINDER_TAG, { minInterval: HOUR_MS });
  }
}
