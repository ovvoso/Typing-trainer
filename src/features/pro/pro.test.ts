import { describe, expect, it } from "vitest";
import {
  isCertificateUnlocked,
  isPromoCode,
  isProActive,
  NO_PRO,
  offerAction,
  RENEW_WINDOW_MS,
  normalizePromoCode,
  parseRedeemResult,
} from "./pro";

describe("frappe Pro", () => {
  it("Pro actif seulement avant sa date de fin", () => {
    const status = { ...NO_PRO, proUntil: 1000 };
    expect(isProActive(status, 999)).toBe(true);
    expect(isProActive(status, 1000)).toBe(false);
    expect(isProActive({ ...status, proUntil: null }, 0)).toBe(false);
  });

  it("certificat débloqué s'il est enregistré sur le serveur", () => {
    const status = { ...NO_PRO, certificates: new Set(["FRP-AAAA-BBBB"]) };
    expect(isCertificateUnlocked(status, "FRP-AAAA-BBBB")).toBe(true);
    expect(isCertificateUnlocked(status, "FRP-CCCC-DDDD")).toBe(false);
  });

  it("lit les réponses de redeem_promo", () => {
    expect(parseRedeemResult({ status: "invalid" })).toEqual({
      status: "invalid",
    });
    expect(parseRedeemResult({ status: "needs_certificate" })).toEqual({
      status: "needs_certificate",
    });
    expect(
      parseRedeemResult({
        status: "ok",
        grants: "pro",
        pro_until: "2026-12-31T00:00:00+00:00",
        certificate: null,
      }),
    ).toEqual({
      status: "ok",
      grants: "pro",
      proUntil: Date.parse("2026-12-31T00:00:00Z"),
    });
    expect(
      parseRedeemResult({
        status: "ok",
        grants: "certificate",
        pro_until: null,
        certificate: "FRP-AAAA-BBBB",
      }),
    ).toEqual({
      status: "ok",
      grants: "certificate",
      certificate: "FRP-AAAA-BBBB",
    });
  });

  it("refuse une réponse inattendue", () => {
    expect(parseRedeemResult(null)).toBeNull();
    expect(parseRedeemResult({ status: "ok", grants: "pro" })).toBeNull();
    expect(
      parseRedeemResult({ status: "ok", grants: "certificate" }),
    ).toBeNull();
    expect(parseRedeemResult({ status: "granted" })).toBeNull();
  });

  it("normalise et valide un code promo", () => {
    expect(normalizePromoCode("  amis 2026 ")).toBe("AMIS2026");
    expect(isPromoCode("AMIS2026")).toBe(true);
    expect(isPromoCode("AB")).toBe(false);
    expect(isPromoCode("AMIS_2026")).toBe(false);
  });

  it("pas de second achat de l'offre en cours", () => {
    const now = 0;
    const later = 30 * RENEW_WINDOW_MS;
    const monthly = { ...NO_PRO, proUntil: later, plan: "monthly" as const };
    const yearly = { ...NO_PRO, proUntil: later, plan: "yearly" as const };
    expect(offerAction(NO_PRO, "monthly", now)).toBe("buy");
    expect(offerAction(monthly, "monthly", now)).toBe("current");
    expect(offerAction(monthly, "yearly", now)).toBe("upgrade");
    expect(offerAction(yearly, "yearly", now)).toBe("current");
    expect(offerAction(yearly, "monthly", now)).toBe("included");
    // Dans les 7 derniers jours : renouvelable.
    const ending = { ...monthly, proUntil: RENEW_WINDOW_MS };
    expect(offerAction(ending, "monthly", now)).toBe("renew");
    // Pro offert par un code : l'annuel reste possible.
    const promo = { ...NO_PRO, proUntil: later };
    expect(offerAction(promo, "monthly", now)).toBe("included");
    expect(offerAction(promo, "yearly", now)).toBe("upgrade");
  });
});
