import type { Locale } from "../../shared/i18n";
import { levelOf, type Certificate } from "./certificate";

/**
 * Partage d'une image : feuille de partage du système (Web Share API, avec
 * fichier) quand le navigateur sait partager des fichiers, sinon
 * téléchargement. https://developer.mozilla.org/docs/Web/API/Navigator/share
 */

/** Le navigateur sait-il partager une image (mobiles surtout) ? */
export function canShareImage(): boolean {
  if (typeof navigator.canShare !== "function") return false;
  try {
    const probe = new File([new Uint8Array(1)], "frappe.png", {
      type: "image/png",
    });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/** Message qui accompagne l'image partagée. */
export function shareMessage(
  certificate: Certificate,
  link: string,
  locale: Locale = "fr",
): string {
  const level = levelOf(certificate.wpm).name[locale];
  if (locale === "en") {
    return `I earned my typing speed certificate: ${String(certificate.wpm)} words per minute, ${String(certificate.accuracy)}% accuracy (${level} level). How fast do you type? ${link}`;
  }
  return `J'ai obtenu mon certificat de vitesse de frappe : ${String(certificate.wpm)} mots par minute, ${String(certificate.accuracy)} % de précision (niveau ${level}). Et toi, tu tapes à combien ? ${link}`;
}

/** Ouvre la feuille de partage ; `false` si la personne l'a fermée. */
export async function shareImage(file: File, text: string): Promise<boolean> {
  try {
    await navigator.share({ files: [file], text });
    return true;
  } catch (error) {
    // Feuille fermée sans partager : rien d'anormal.
    if (error instanceof DOMException && error.name === "AbortError") {
      return false;
    }
    throw error;
  }
}

/** Télécharge le fichier (lien temporaire). */
export function downloadFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Laisse au navigateur le temps de lancer le téléchargement.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
