import { Crown } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { useT } from "../../shared/i18n";

/**
 * Accès à frappe Pro depuis la barre du haut : toujours visible, sans
 * fenêtre surgissante. Pour un abonné, il rappelle simplement son offre.
 */
export function ProButton({ pro }: { pro: boolean }) {
  const t = useT();
  return (
    <a
      href={hrefFor("pro")}
      aria-label={
        pro
          ? t({ fr: "Ton offre frappe Pro", en: "Your frappe Pro plan" })
          : t({ fr: "Découvrir les offres Pro", en: "See Pro plans" })
      }
      className={`press flex min-h-10 items-center gap-1.5 rounded-2xl px-3 text-sm font-black tracking-wide uppercase ${
        pro
          ? "border-2 border-accent/60 bg-accent/15 text-accent-ink [--press:color-mix(in_oklab,var(--color-accent),transparent_40%)]"
          : "bg-accent text-on-accent [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
      }`}
    >
      <Crown size={18} strokeWidth={2.5} aria-hidden="true" />
      Pro
    </a>
  );
}
