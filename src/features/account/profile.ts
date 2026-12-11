import type { User } from "@supabase/supabase-js";
import { rawStorage } from "../../shared/storage";
import { loadClient } from "./client";

/** Profil public du compte, gardé dans les métadonnées de l'utilisateur. */
export interface Profile {
  /** Nom affiché (tiré de l'e-mail tant qu'il n'est pas choisi). */
  name: string;
  /** L'utilisateur a choisi son nom (sinon, on l'invite à le faire). */
  named: boolean;
  /** Photo de profil, ou `null` (initiale sur pastille de couleur). */
  avatarUrl: string | null;
}

/** Dossier des photos de profil (Supabase Storage, lecture publique). */
const AVATAR_BUCKET = "avatars";
/** Côté de la photo enregistrée, en pixels (affichée à 96 px au plus, écrans 2x). */
export const AVATAR_SIZE = 256;
export const NAME_MAX_LENGTH = 40;

/**
 * Nom par défaut, tiré de l'e-mail : « awa.ba@… » devient « Awa Ba ». Les
 * chiffres et signes sont retirés ; sans lettre, « Joueur ».
 */
export function defaultName(email: string): string {
  const local = email.split("@")[0] ?? "";
  const words = local
    .split(/[^\p{L}]+/u)
    .filter((word) => word !== "")
    .map((word) => word.charAt(0).toLocaleUpperCase("fr") + word.slice(1));
  return words.length === 0 ? "Joueur" : cleanName(words.join(" "));
}

/** Nom saisi, nettoyé : espaces superflus retirés, longueur limitée. */
export function cleanName(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, NAME_MAX_LENGTH);
}

function readString(
  metadata: Record<string, unknown>,
  key: string,
): string | null {
  const value = metadata[key];
  return typeof value === "string" && value !== "" ? value : null;
}

export function profileFromUser(
  user: Pick<User, "email" | "user_metadata">,
): Profile {
  const metadata = user.user_metadata as Record<string, unknown>;
  const chosen = readString(metadata, "display_name");
  return {
    name: chosen ?? defaultName(user.email ?? ""),
    named: chosen !== null,
    avatarUrl: readString(metadata, "avatar_url"),
  };
}

/**
 * Recadre l'image au centre en carré, la réduit à AVATAR_SIZE et l'encode en
 * WebP : une photo de téléphone de plusieurs Mo devient un fichier de
 * quelques Ko.
 */
export async function resizeAvatar(file: Blob): Promise<Blob> {
  // L'orientation EXIF des photos de téléphone est appliquée par défaut.
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponible");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  );
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Encodage de l'image impossible"));
      },
      "image/webp",
      0.85,
    );
  });
}

function avatarPath(userId: string): string {
  return `${userId}/avatar.webp`;
}

/** Enregistre le nom affiché. */
export async function saveName(name: string): Promise<void> {
  const client = await loadClient();
  const { error } = await client.auth.updateUser({
    data: { display_name: cleanName(name) },
  });
  if (error) throw error;
}

/** Envoie la nouvelle photo (déjà réduite) et l'associe au compte. */
export async function saveAvatar(userId: string, image: Blob): Promise<void> {
  const client = await loadClient();
  const bucket = client.storage.from(AVATAR_BUCKET);
  const path = avatarPath(userId);
  const { error } = await bucket.upload(path, image, {
    upsert: true,
    contentType: "image/webp",
    cacheControl: "31536000",
  });
  if (error) throw error;
  // Même adresse à chaque envoi : la version force le rechargement.
  const { publicUrl } = bucket.getPublicUrl(path).data;
  const { error: updateError } = await client.auth.updateUser({
    data: { avatar_url: `${publicUrl}?v=${String(Date.now())}` },
  });
  if (updateError) throw updateError;
}

/** Retire la photo (l'initiale reprend sa place). */
export async function removeAvatar(userId: string): Promise<void> {
  const client = await loadClient();
  const { error } = await client.storage
    .from(AVATAR_BUCKET)
    .remove([avatarPath(userId)]);
  if (error) throw error;
  const { error: updateError } = await client.auth.updateUser({
    data: { avatar_url: null },
  });
  if (updateError) throw updateError;
}

/** Déconnecte le compte sur tous les appareils (sessions révoquées). */
export async function signOutEverywhere(): Promise<void> {
  const client = await loadClient();
  const { error } = await client.auth.signOut({ scope: "global" });
  if (error) throw error;
}

/** Compte dont les données sont sur cet appareil (voir sync/engine.ts). */
const SYNC_OWNER_KEY = "sync.owner";

/**
 * Supprime définitivement le compte : photo, données synchronisées et
 * identifiants. Les progrès restent sur cet appareil et seront fusionnés
 * avec un éventuel nouveau compte.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const client = await loadClient();
  // La photo d'abord : le stockage ne se vide pas depuis la base.
  await client.storage.from(AVATAR_BUCKET).remove([avatarPath(userId)]);
  const { error } = await client.rpc("delete_account");
  if (error) throw error;
  rawStorage.removeItem(SYNC_OWNER_KEY);
  await client.auth.signOut({ scope: "local" });
}
