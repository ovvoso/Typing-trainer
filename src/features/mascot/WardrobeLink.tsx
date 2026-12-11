import { ChevronRight } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Mascot } from "./Mascot";
import { useT } from "../../shared/i18n";

/** Lien vers la garde-robe de Clac (profil, badges). */
export function WardrobeLink() {
  const t = useT();
  return (
    <a
      href={hrefFor("wardrobe")}
      className="press flex items-center gap-4 rounded-3xl border-2 border-b-4 border-border bg-surface p-4 [--press:var(--color-border)]"
    >
      <Mascot size={56} className="shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lg font-black text-text">
          {t({ fr: "La garde-robe de Clac", en: "Clac's wardrobe" })}
        </span>
        <span className="text-sm font-semibold text-subtle">
          {t({
            fr: "Chapeaux, lunettes et accessoires à gagner en progressant.",
            en: "Hats, glasses and accessories to earn as you progress.",
          })}
        </span>
      </span>
      <ChevronRight size={24} aria-hidden="true" className="text-subtle" />
    </a>
  );
}
