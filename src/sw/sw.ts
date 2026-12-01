/**
 * Service worker (stratégie « injectManifest » de vite-plugin-pwa) :
 * https://vite-pwa-org.netlify.app/guide/inject-manifest.html
 *
 * - Hors ligne : mêmes règles de cache qu'avant (tout est préchargé, sauf la
 *   bibliothèque des comptes, gardée en cache à la première connexion).
 * - Rappels d'entraînement : clic sur une notification, et vérification
 *   périodique en arrière-plan quand le navigateur le permet.
 */
import { ExpirationPlugin } from "workbox-expiration";
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { CacheFirst } from "workbox-strategies";
import { dayKey } from "../shared/day";
import {
  dueReminder,
  REMINDER_TAG,
  REMINDER_URL,
} from "../features/reminders/reminders";
import { markShown, readSnapshot } from "../features/reminders/snapshotStore";

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: (string | { url: string; revision: string | null })[];
};

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html")));
registerRoute(
  /\/assets\/supabase-[\w-]+\.js$/,
  new CacheFirst({
    cacheName: "account-lib",
    plugins: [new ExpirationPlugin({ maxEntries: 2 })],
  }),
);

// La mise à jour attend l'accord de l'utilisateur (registerType: "prompt").
self.addEventListener("message", (event) => {
  const data: unknown = event.data;
  if (
    typeof data === "object" &&
    data !== null &&
    (data as { type?: unknown }).type === "SKIP_WAITING"
  ) {
    void self.skipWaiting();
  }
});

/** Ouvre (ou ramène au premier plan) l'app sur la carte des leçons. */
async function openApp(): Promise<void> {
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  const open = windows[0];
  if (open) {
    await open.focus();
    return;
  }
  await self.clients.openWindow(REMINDER_URL);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openApp());
});

/** Montre le rappel du jour s'il est dû (app fermée ou en arrière-plan). */
async function remind(): Promise<void> {
  const now = Date.now();
  const notice = dueReminder(await readSnapshot(), now);
  if (!notice) return;
  await self.registration.showNotification(notice.title, {
    body: notice.body,
    tag: REMINDER_TAG,
    icon: "/pwa-192x192.png",
    badge: "/pwa-64x64.png",
  });
  await markShown(dayKey(now));
}

/**
 * Periodic Background Sync (Chrome, Edge et Android, app installée) : le
 * navigateur réveille le service worker de temps en temps, à son rythme.
 * https://developer.mozilla.org/docs/Web/API/Web_Periodic_Background_Synchronization_API
 */
interface PeriodicSyncEvent extends ExtendableEvent {
  readonly tag: string;
}

self.addEventListener("periodicsync", (event: Event) => {
  const sync = event as PeriodicSyncEvent;
  if (sync.tag === REMINDER_TAG) sync.waitUntil(remind());
});
