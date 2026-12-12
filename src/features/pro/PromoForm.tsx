import { useId, useState, type FormEvent } from "react";
import { Ticket } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { INPUT, LABEL } from "../account/fields";
import { loadClient } from "../account/client";
import type { Certificate } from "../certificate/certificate";
import { explainProError, redeemPromo } from "./api";
import { isPromoCode, normalizePromoCode, type RedeemResult } from "./pro";
import { useT, type Text } from "../../shared/i18n";

type Status =
  { kind: "idle" } | { kind: "working" } | { kind: "error"; message: Text };

/** Message pour un code refusé par le serveur. */
function refusal(result: Exclude<RedeemResult, { status: "ok" }>): Text {
  switch (result.status) {
    case "invalid":
      return {
        fr: "Ce code n'est pas valide ou a expiré.",
        en: "This code is not valid or has expired.",
      };
    case "already_used":
      return {
        fr: "Tu as déjà utilisé ce code.",
        en: "You already used this code.",
      };
    case "needs_certificate":
      return {
        fr: "Ce code débloque un certificat : passe le test certifié, puis saisis-le sous ton certificat.",
        en: "This code unlocks a certificate: take the certified test, then enter it under your certificate.",
      };
  }
}

/**
 * Saisie d'un code promo. `certificate` : le certificat que le code
 * débloquera s'il en débloque un.
 */
export function PromoForm({
  certificate,
  onRedeemed,
}: {
  certificate: Certificate | null;
  onRedeemed: (result: Extract<RedeemResult, { status: "ok" }>) => void;
}) {
  const id = useId();
  const t = useT();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const normalized = normalizePromoCode(code);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isPromoCode(normalized) || status.kind === "working") return;
    setStatus({ kind: "working" });
    try {
      const client = await loadClient();
      const result = await redeemPromo(client, normalized, certificate);
      if (result.status === "ok") {
        setStatus({ kind: "idle" });
        setCode("");
        onRedeemed(result);
      } else {
        setStatus({ kind: "error", message: refusal(result) });
      }
    } catch (error) {
      setStatus({ kind: "error", message: explainProError(error) });
    }
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex w-full flex-col gap-2 text-left"
    >
      <label htmlFor={`${id}-code`} className={LABEL}>
        {t({ fr: "Code promo", en: "Promo code" })}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={`${id}-code`}
          value={code}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={t({ fr: "EX. AMIS2026", en: "E.G. FRIENDS2026" })}
          aria-invalid={status.kind === "error"}
          aria-describedby={status.kind === "error" ? `${id}-error` : undefined}
          onChange={(e) => {
            setCode(e.target.value);
            if (status.kind === "error") setStatus({ kind: "idle" });
          }}
          className={`${INPUT} uppercase`}
        />
        <Button
          type="submit"
          variant="secondary"
          size="lg"
          disabled={!isPromoCode(normalized) || status.kind === "working"}
          icon={<Ticket size={20} aria-hidden="true" />}
          className="shrink-0"
        >
          {status.kind === "working"
            ? t({ fr: "Vérification…", en: "Checking…" })
            : t({ fr: "Utiliser", en: "Apply" })}
        </Button>
      </div>
      {status.kind === "error" && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm font-semibold text-error"
        >
          {t(status.message)}
        </p>
      )}
    </form>
  );
}
