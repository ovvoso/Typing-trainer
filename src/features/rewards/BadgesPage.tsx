import { PageHeader } from "../../shared/ui/PageHeader";
import { WardrobeLink } from "../mascot/WardrobeLink";
import { BadgesSection } from "./BadgesSection";

/** Onglet Badges : toute la collection, et ce qui reste à gagner. */
export function BadgesPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Badges"
        description="Des médailles à gagner en progressant : leçons, séries, vitesse, précision…"
      />
      <WardrobeLink />
      <BadgesSection showTitle={false} />
    </div>
  );
}
