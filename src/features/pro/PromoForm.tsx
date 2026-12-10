import { useId, useState, type FormEvent } from "react";
import { Ticket } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { INPUT, LABEL } from "../account/fields";
import { loadClient } from "../account/client";
import type { Certificate } from "../certificate/certificate";
import { explainProError, redeemPromo } from "./api";
import { isPromoCode, normalizePromoCode, type RedeemResult } from "./pro";

type Status =
  { kind: "idle" } | { kind: "working" } | { kind: "error"; message: string };

/** Message pour un code refusé par le serveur. */
function refusal(result: Exclude<RedeemResult, { status: "ok" }>): string {
  switch (result.status) {
    case "invalid":
      return "Ce code n'est pas valide ou a expiré.";
    case "already_used":
      return "Tu as déjà utilisé ce code.";
    case "needs_certificate":
      return "Ce code débloque un certificat : passe le test certifié, puis saisis-le sous ton certificat.";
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
        Code promo
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={`${id}-code`}
          value={code}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="EX. AMIS2026"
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
          {status.kind === "working" ? "Vérification…" : "Utiliser"}
        </Button>
      </div>
      {status.kind === "error" && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm font-semibold text-error"
        >
          {status.message}
        </p>
      )}
    </form>
  );
}
