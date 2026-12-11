import { PageHeader } from "../../shared/ui/PageHeader";
import { WardrobeLink } from "../mascot/WardrobeLink";
import { BadgesSection } from "./BadgesSection";
import { useT } from "../../shared/i18n";

/** Onglet Badges : toute la collection, et ce qui reste à gagner. */
export function BadgesPage() {
  const t = useT();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Badges"
        description={t({
          fr: "Des médailles à gagner en progressant : leçons, séries, vitesse, précision…",
          en: "Medals to earn as you progress: lessons, streaks, speed, accuracy…",
        })}
      />
      <WardrobeLink />
      <BadgesSection showTitle={false} />
    </div>
  );
}
