import { parseSnapshot, type ReminderSnapshot } from "./reminders";

/**
 * Instantané des rappels dans IndexedDB : le seul stockage que la page et le
 * service worker partagent (localStorage n'existe pas dans un worker).
 * https://developer.mozilla.org/docs/Web/API/IndexedDB_API
 */

const DB_NAME = "frappe";
const STORE = "reminders";
const KEY = "snapshot";

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => {
      resolve(req.result);
    };
    req.onerror = () => {
      reject(req.error ?? new Error("IndexedDB"));
    };
  });
}

let opening: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!opening) {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE);
    };
    opening = request(req);
    // Échec (navigation privée, stockage bloqué) : on réessaiera plus tard.
    opening.catch(() => {
      opening = null;
    });
  }
  return opening;
}

/** Lit, transforme et réécrit l'instantané dans une seule transaction. */
async function update(
  change: (current: ReminderSnapshot | null) => ReminderSnapshot | null,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  const next = change(parseSnapshot(await request(store.get(KEY))));
  if (next) store.put(next, KEY);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => {
      resolve();
    };
    tx.onerror = tx.onabort = () => {
      reject(tx.error ?? new Error("IndexedDB"));
    };
  });
}

export async function readSnapshot(): Promise<ReminderSnapshot | null> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  return parseSnapshot(await request(tx.objectStore(STORE).get(KEY)));
}

/** Enregistre réglages et progression ; garde le dernier jour de rappel. */
export function writeSnapshot(
  next: Omit<ReminderSnapshot, "lastShownDay">,
): Promise<void> {
  return update((current) => ({
    ...next,
    lastShownDay: current?.lastShownDay ?? null,
  }));
}

/** Note qu'un rappel a été montré `day` (plus d'autre ce jour-là). */
export function markShown(day: string): Promise<void> {
  return update((current) =>
    current ? { ...current, lastShownDay: day } : null,
  );
}
