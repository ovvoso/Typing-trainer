import { Crown } from "lucide-react";
import { useState } from "react";

const COLORS = [
  "var(--color-info)",
  "var(--color-purple)",
  "var(--color-pink)",
  "var(--color-streak)",
  "var(--color-success)",
  "var(--color-teal)",
];

/** Couleur stable pour un nom (toujours la même pour un même compte). */
function colorFor(name: string): string {
  let hash = 0;
  for (const char of name)
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return COLORS[hash % COLORS.length] ?? "var(--color-info)";
}

/**
 * Photo de profil, ou initiale sur une pastille de couleur (pas de photo, ou
 * photo inaccessible hors ligne). Décoratif : le nom est donné à côté.
 */
export function Avatar({
  name,
  url,
  size = 40,
  pro = false,
}: {
  name: string;
  url: string | null;
  size?: number;
  /** Abonné frappe Pro : petite couronne en haut à droite. */
  pro?: boolean;
}) {
  const picture = <Picture name={name} url={url} size={size} />;
  if (!pro) return picture;
  const badge = Math.max(16, Math.round(size * 0.42));
  return (
    <span className="relative inline-flex shrink-0">
      {picture}
      <span
        aria-hidden="true"
        style={{
          width: badge,
          height: badge,
          top: -badge * 0.25,
          right: -badge * 0.25,
        }}
        className="absolute flex items-center justify-center rounded-full border-2 border-surface bg-[#ffc21a] text-[#7a5200]"
      >
        <Crown
          size={Math.round(badge * 0.62)}
          strokeWidth={2.75}
          fill="currentColor"
        />
      </span>
    </span>
  );
}

function Picture({
  name,
  url,
  size,
}: {
  name: string;
  url: string | null;
  size: number;
}) {
  // Adresse de la photo qui n'a pas pu être chargée (on affiche l'initiale).
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const style = { width: size, height: size };

  if (url !== null && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        style={style}
        className="shrink-0 rounded-full bg-border object-cover"
        onError={() => {
          setFailedUrl(url);
        }}
      />
    );
  }
  // Initiale en contenu CSS (`::before`) : elle n'entre pas dans le texte
  // visible du bouton qui contient l'avatar (WCAG 2.5.3, nom et libellé).
  return (
    <span
      aria-hidden="true"
      data-initial={Array.from(name)[0] ?? "?"}
      style={{
        ...style,
        fontSize: size * 0.45,
        backgroundColor: colorFor(name),
      }}
      className="flex shrink-0 items-center justify-center rounded-full font-black text-on-bright uppercase before:content-[attr(data-initial)]"
    />
  );
}
