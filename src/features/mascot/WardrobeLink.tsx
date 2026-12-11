import { ChevronRight } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { Mascot } from "./Mascot";

/** Lien vers la garde-robe de Clac (profil, badges). */
export function WardrobeLink() {
  return (
    <a
      href={hrefFor("wardrobe")}
      className="press flex items-center gap-4 rounded-3xl border-2 border-b-4 border-border bg-surface p-4 [--press:var(--color-border)]"
    >
      <Mascot size={56} className="shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lg font-black text-text">
          La garde-robe de Clac
        </span>
        <span className="text-sm font-semibold text-subtle">
          Chapeaux, lunettes et accessoires à gagner en progressant.
        </span>
      </span>
      <ChevronRight size={24} aria-hidden="true" className="text-subtle" />
    </a>
  );
}
