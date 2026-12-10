import { describe, expect, it } from "vitest";
import {
  formatFcfa,
  isCertificateUnlocked,
  isPromoCode,
  isProActive,
  normalizePromoCode,
  parseRedeemResult,
  yearlySaving,
} from "./pro";

describe("frappe Pro", () => {
  it("Pro actif seulement avant sa date de fin", () => {
    const status = { proUntil: 1000, certificates: new Set<string>() };
    expect(isProActive(status, 999)).toBe(true);
    expect(isProActive(status, 1000)).toBe(false);
    expect(isProActive({ ...status, proUntil: null }, 0)).toBe(false);
  });

  it("certificat débloqué s'il est enregistré sur le serveur", () => {
    const status = { proUntil: null, certificates: new Set(["FRP-AAAA-BBBB"]) };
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

  it("affiche les prix en francs CFA", () => {
    expect(formatFcfa(15000).replace(/\s/g, " ")).toBe("15 000 FCFA");
    expect(yearlySaving(2000, 15000)).toBe(38);
  });
});
