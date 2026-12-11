import { Star } from "lucide-react";
import { useT } from "../../shared/i18n";

/** Étoiles obtenues sur 3 (décoratif : le nombre est donné en texte). */
export function Stars({ count, size = 16 }: { count: number; size?: number }) {
  const t = useT();
  return (
    <span
      className="flex items-center gap-0.5"
      role="img"
      aria-label={t({
        fr: `${String(count)} étoile${count > 1 ? "s" : ""} sur 3`,
        en: `${String(count)} star${count > 1 ? "s" : ""} out of 3`,
      })}
    >
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          size={size}
          strokeWidth={2.5}
          aria-hidden="true"
          className={
            n <= count ? "fill-accent text-accent" : "fill-border text-border"
          }
        />
      ))}
    </span>
  );
}
