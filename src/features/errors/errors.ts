/**
 * Erreurs d'affichage : reconnaître celles qui viennent d'un morceau de l'app
 * impossible à télécharger (hors ligne, ou nouvelle version en ligne dont les
 * anciens fichiers n'existent plus). Recharger la page suffit alors.
 * Messages des navigateurs : Chrome « Failed to fetch dynamically imported
 * module », Firefox « error loading dynamically imported module », Safari
 * « Importing a module script failed ».
 */
const CHUNK_ERRORS = [
  /dynamically imported module/i,
  /importing a module script failed/i,
];

export function isChunkLoadError(error: Error): boolean {
  return CHUNK_ERRORS.some((pattern) => pattern.test(error.message));
}

/** Toute valeur levée, sous forme d'`Error` (on peut lever n'importe quoi). */
export function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}
