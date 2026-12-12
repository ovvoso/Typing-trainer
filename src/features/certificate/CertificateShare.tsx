import { useState, type ReactNode, type RefObject } from "react";
import { Download, Printer, Share2 } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import type { Certificate } from "./certificate";
import { canShareImage, downloadFile, shareImage, shareMessage } from "./share";
import { useLocale, useT } from "../../shared/i18n";

type Status = "idle" | "working" | "error";

/** Lien vers la présentation de frappe, joint au partage. */
function landingLink(): string {
  return new URL("/decouvrir/", window.location.origin).href;
}

/**
 * Partager (mobile), télécharger en image, imprimer. L'image est dessinée à
 * la demande (module chargé au premier clic), d'après le certificat affiché
 * dans `card`.
 */
export function CertificateShare({
  certificate,
  card,
}: {
  certificate: Certificate;
  /** Contient le certificat affiché (`#certificate`). */
  card: RefObject<HTMLElement | null>;
}) {
  const t = useT();
  const locale = useLocale();
  const [status, setStatus] = useState<Status>("idle");
  const [canShare] = useState(canShareImage);

  const run = async (action: "share" | "download") => {
    const element = card.current?.querySelector<HTMLElement>("#certificate");
    if (!element || status === "working") return;
    setStatus("working");
    try {
      const { certificateImage, imageFileName } =
        await import("./certificateImage");
      const blob = await certificateImage(element);
      const name = imageFileName(certificate.code);
      if (action === "share") {
        const file = new File([blob], name, { type: "image/png" });
        await shareImage(
          file,
          shareMessage(certificate, landingLink(), locale),
        );
      } else {
        downloadFile(blob, name);
      }
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  const working = status === "working";
  const share = (
    <Button
      size="lg"
      block
      disabled={working}
      onClick={() => void run("share")}
      icon={<Share2 size={20} aria-hidden="true" />}
    >
      {t({ fr: "Partager mon certificat", en: "Share my certificate" })}
    </Button>
  );
  const download = (
    <Button
      size="lg"
      block
      variant={canShare ? "secondary" : "primary"}
      disabled={working}
      onClick={() => void run("download")}
      icon={<Download size={20} aria-hidden="true" />}
    >
      {t({ fr: "Télécharger l'image", en: "Download the image" })}
    </Button>
  );
  const print = (
    <Button
      size="lg"
      block
      variant="secondary"
      onClick={() => {
        window.print();
      }}
      icon={<Printer size={20} aria-hidden="true" />}
    >
      {t({ fr: "Imprimer ou PDF", en: "Print or PDF" })}
    </Button>
  );

  return (
    <div className="flex w-full flex-col gap-3">
      {canShare && share}
      <Row>
        {download}
        {print}
      </Row>
      <p role="status" className="min-h-5 text-sm font-semibold text-subtle">
        {working &&
          t({ fr: "Préparation de l'image…", en: "Preparing the image…" })}
        {status === "error" &&
          t({
            fr: "L'image n'a pas pu être créée. Réessaie, ou imprime le certificat en PDF.",
            en: "The image could not be created. Try again, or print the certificate as PDF.",
          })}
      </p>
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3 sm:flex-row">{children}</div>;
}
