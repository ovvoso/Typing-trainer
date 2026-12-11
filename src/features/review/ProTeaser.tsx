import { Crown } from "lucide-react";
import { hrefFor } from "../../app/routes";

/**
 * Invitation à la révision ciblée de frappe Pro : le nombre de mots ratés
 * qui attendent d'être retravaillés.
 */
export function ProTeaser({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <a
      href={hrefFor("pro")}
      className="flex w-full max-w-lg items-center gap-3 rounded-2xl border-2 border-[#e0a800] bg-[#ffc21a]/15 p-4 text-left transition-colors hover:bg-[#ffc21a]/25"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ffc21a] text-[#5c3d00]">
        <Crown size={22} aria-hidden="true" fill="currentColor" />
      </span>
      <span className="flex flex-col">
        <span className="font-black text-text">
          {count} mot{count > 1 ? "s" : ""} raté{count > 1 ? "s" : ""} à
          retravailler
        </span>
        <span className="text-sm font-semibold text-subtle">
          La révision ciblée frappe Pro les reprend un par un.
        </span>
      </span>
    </a>
  );
}
