import { useState } from "react";
import { NotebookPen } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { useT } from "../../shared/i18n";
import { Card } from "../../shared/ui/Card";
import { useHomework } from "./homework";
import { HomeworkRow } from "./HomeworkItem";

/** Devoirs à faire, en haut de la carte des leçons (rien s'il n'y en a pas). */
export function HomeworkCard() {
  const t = useT();
  const items = useHomework();
  const [now] = useState(Date.now);
  const pending = items.filter((item) => !item.done);
  if (pending.length === 0) return null;
  const classes = new Set(pending.map((item) => item.classId)).size;
  return (
    <Card
      title={t({ fr: "Devoirs de ta classe", en: "Class homework" })}
      icon={<NotebookPen size={22} aria-hidden="true" />}
    >
      <ul className="flex flex-col gap-2">
        {pending.slice(0, 3).map((item) => (
          <HomeworkRow
            key={item.id}
            assignment={item}
            done={false}
            now={now}
            className={classes > 1 ? item.className : undefined}
          />
        ))}
      </ul>
      {pending.length > 3 && (
        <a
          href={hrefFor("classes")}
          className="text-sm font-extrabold text-info-ink"
        >
          {t({
            fr: `Voir les ${String(pending.length)} devoirs`,
            en: `See all ${String(pending.length)} assignments`,
          })}
        </a>
      )}
    </Card>
  );
}
