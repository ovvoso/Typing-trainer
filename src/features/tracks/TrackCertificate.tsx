import { useId, useRef, useState } from "react";
import { ArrowLeft, Crown } from "lucide-react";
import { goBack, hrefFor } from "../../app/routes";
import { useT } from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { INPUT, LABEL } from "../account/fields";
import {
  certificateCode,
  certificateName,
  type Certificate,
} from "../certificate/certificate";
import { CertificateCard } from "../certificate/CertificateCard";
import { CertificateShare } from "../certificate/CertificateShare";
import { useLayout } from "../keyboard/LayoutContext";
import type { LessonProgress } from "../lessons/store";
import { MascotSays } from "../mascot/Mascot";
import { trackCertificate, trackHref, type Track } from "./tracks";

/**
 * Certificat d'un parcours métier : les résultats de l'examen réussi. Il se
 * télécharge, s'imprime et se partage avec frappe Pro.
 */
export function TrackCertificate({
  track,
  progress,
  pro,
  accountName,
}: {
  track: Track;
  progress: LessonProgress;
  pro: boolean;
  /** Nom du compte connecté ; sinon le nom se saisit ici. */
  accountName: string | null;
}) {
  const t = useT();
  const id = useId();
  const card = useRef<HTMLDivElement>(null);
  const layout = useLayout().id;
  const [typedName, setName] = useState(certificateName.load);
  const name = (accountName ?? typedName).trim();
  const result = trackCertificate(track, progress);

  const back = (
    <div className="flex items-center gap-3 self-start">
      <Button
        variant="ghost"
        onClick={() => {
          goBack(trackHref(track));
        }}
        aria-label={t({ fr: "Retour au parcours", en: "Back to the track" })}
        className="!px-2"
        icon={<ArrowLeft size={28} strokeWidth={2.5} aria-hidden="true" />}
      />
      <h1 className="text-2xl font-black text-text">
        {t({ fr: "Certificat de parcours", en: "Track certificate" })}
      </h1>
    </div>
  );

  if (result === null) {
    return (
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6">
        {back}
        <MascotSays mood="encourage">
          {t({
            fr: "Réussis l'examen du parcours pour obtenir ton certificat. Je t'attends !",
            en: "Pass the track exam to earn your certificate. I'm waiting for you!",
          })}
        </MascotSays>
        <a
          href={trackHref(track)}
          className="press flex min-h-13 items-center justify-center rounded-2xl bg-accent px-6 font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          {t({ fr: "Aller au parcours", en: "Go to the track" })}
        </a>
      </section>
    );
  }

  const base = { ...result, name, layout };
  const certificate: Certificate = {
    ...base,
    // Le parcours entre dans le code : un code par parcours réussi.
    code: certificateCode({ ...base, name: `${name}|${track.id}` }),
  };

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 text-center">
      {back}
      <MascotSays mood="cheer">
        {t({
          fr: `Examen réussi : tu maîtrises le parcours ${t(track.title)} !`,
          en: `Exam passed: you've mastered the ${t(track.title)} track!`,
        })}
      </MascotSays>
      {!accountName && (
        <div className="flex w-full max-w-lg flex-col gap-1.5 text-left">
          <label htmlFor={`${id}-name`} className={LABEL}>
            {t({ fr: "Nom sur le certificat", en: "Name on the certificate" })}
          </label>
          <input
            id={`${id}-name`}
            value={typedName}
            maxLength={40}
            autoComplete="name"
            onChange={(e) => {
              setName(e.target.value);
              certificateName.save(e.target.value.trim());
            }}
            className={INPUT}
          />
        </div>
      )}
      <div ref={card} className="flex w-full justify-center">
        <CertificateCard
          certificate={certificate}
          preview={!pro}
          track={track.title}
        />
      </div>
      <div className="flex w-full max-w-lg flex-col gap-3">
        {pro ? (
          <CertificateShare certificate={certificate} card={card} />
        ) : (
          <a
            href={hrefFor("pro")}
            className="press flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-[#ffc21a] px-6 font-extrabold tracking-wide text-[#5c3d00] uppercase [--press:#b98500]"
          >
            <Crown size={20} aria-hidden="true" fill="currentColor" />
            {t({
              fr: "Télécharger avec frappe Pro",
              en: "Download with frappe Pro",
            })}
          </a>
        )}
      </div>
    </section>
  );
}
