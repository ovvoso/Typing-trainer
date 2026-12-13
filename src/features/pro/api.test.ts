import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Certificate } from "../certificate/certificate";
import {
  canPay,
  createPayment,
  fetchPaymentConfig,
  fetchProStatus,
  PaymentClosedError,
  ProRequiredError,
  ProUnavailableError,
  redeemPromo,
  simulatePayment,
  TooManyAttemptsError,
  unlockCertificate,
} from "./api";

interface Result {
  data: unknown;
  error: { code?: string; message: string } | null;
}

const CERTIFICATE: Certificate = {
  name: "Awa",
  wpm: 42,
  accuracy: 97,
  date: 1_765_000_000_000,
  code: "FRP-AAAA-BBBB",
  layout: "bepo",
};

function fakeClient({
  rpc = { data: null, error: null },
  access = { data: null, error: null },
  certificates = { data: [], error: null },
}: {
  rpc?: Result;
  access?: Result;
  certificates?: Result;
}) {
  const calls: unknown[] = [];
  const client = {
    rpc: (name: string, args: unknown) => {
      calls.push([name, args]);
      return Promise.resolve(rpc);
    },
    from: (table: string) => ({
      select: () => ({
        eq: () =>
          table === "pro_access"
            ? { maybeSingle: () => Promise.resolve(access) }
            : Promise.resolve(certificates),
      }),
    }),
  };
  return { client: client as unknown as SupabaseClient, calls };
}

describe("API de frappe Pro", () => {
  it("lit les offres et les certificats débloqués", async () => {
    const { client, calls } = fakeClient({
      rpc: {
        data: {
          pro_until: "2027-01-01T00:00:00Z",
          plan: null,
          pro_source: "teacher",
          class_until: null,
          class_plan: null,
          class_owner: false,
          class_member: true,
        },
        error: null,
      },
      certificates: { data: [{ code: "FRP-AAAA-BBBB" }], error: null },
    });
    const status = await fetchProStatus(client, "u1");
    expect(calls[0]).toEqual(["access_status", undefined]);
    expect(status.proUntil).toBe(Date.parse("2027-01-01T00:00:00Z"));
    expect(status.proSource).toBe("teacher");
    expect(status.classMember).toBe(true);
    expect(status.classOwner).toBe(false);
    expect([...status.certificates]).toEqual(["FRP-AAAA-BBBB"]);
  });

  it("lit l'offre Classe du formateur", async () => {
    const { client } = fakeClient({
      rpc: {
        data: {
          pro_until: "2027-01-01T00:00:00Z",
          pro_source: "class",
          class_until: "2027-01-01T00:00:00Z",
          class_plan: "class_yearly",
          class_owner: true,
          class_member: false,
        },
        error: null,
      },
    });
    const status = await fetchProStatus(client, "u1");
    expect(status.classUntil).toBe(Date.parse("2027-01-01T00:00:00Z"));
    expect(status.classPlan).toBe("class_yearly");
    expect(status.classOwner).toBe(true);
  });

  it("serveur sans offre Classe : lit l'abonnement Pro", async () => {
    const { client } = fakeClient({
      rpc: { data: null, error: { code: "PGRST202", message: "x" } },
      access: { data: { pro_until: "2999-01-01T00:00:00Z" }, error: null },
    });
    const status = await fetchProStatus(client, "u1");
    expect(status.proUntil).toBe(Date.parse("2999-01-01T00:00:00Z"));
    expect(status.proSource).toBe("pro");
    expect(status.classUntil).toBeNull();
  });

  it("fonction en erreur : lit quand même l'abonnement Pro", async () => {
    const { client } = fakeClient({
      rpc: { data: null, error: { code: "42883", message: "x" } },
      access: { data: { pro_until: "2999-01-01T00:00:00Z" }, error: null },
    });
    const status = await fetchProStatus(client, "u1");
    expect(status.proSource).toBe("pro");
  });

  it("sans abonnement : aucune date de fin", async () => {
    const { client } = fakeClient({});
    const status = await fetchProStatus(client, "u1");
    expect(status.proUntil).toBeNull();
    expect(status.proSource).toBeNull();
    expect(status.certificates.size).toBe(0);
  });

  it("serveur sans Pro : erreur dédiée", async () => {
    const { client } = fakeClient({
      rpc: { data: null, error: { code: "PGRST202", message: "x" } },
      access: { data: null, error: { code: "PGRST205", message: "x" } },
    });
    await expect(fetchProStatus(client, "u1")).rejects.toBeInstanceOf(
      ProUnavailableError,
    );
  });

  it("envoie le code et le certificat au serveur", async () => {
    const { client, calls } = fakeClient({
      rpc: {
        data: {
          status: "ok",
          grants: "certificate",
          certificate: CERTIFICATE.code,
        },
        error: null,
      },
    });
    const result = await redeemPromo(client, "AMIS2026", CERTIFICATE);
    expect(result).toEqual({
      status: "ok",
      grants: "certificate",
      certificate: CERTIFICATE.code,
    });
    expect(calls).toEqual([
      [
        "redeem_promo",
        {
          p_code: "AMIS2026",
          p_certificate: {
            code: CERTIFICATE.code,
            name: "Awa",
            wpm: 42,
            accuracy: 97,
            date: CERTIFICATE.date,
            layout: "bepo",
          },
        },
      ],
    ]);
  });

  it("trop d'essais et Pro requis : erreurs dédiées", async () => {
    const tooMany = fakeClient({
      rpc: { data: null, error: { code: "P0002", message: "Trop d'essais" } },
    });
    await expect(
      redeemPromo(tooMany.client, "AMIS2026", null),
    ).rejects.toBeInstanceOf(TooManyAttemptsError);

    const notPro = fakeClient({
      rpc: { data: null, error: { code: "P0003", message: "Pro requis" } },
    });
    await expect(
      unlockCertificate(notPro.client, CERTIFICATE),
    ).rejects.toBeInstanceOf(ProRequiredError);
  });

  it("débloque un certificat avec Pro", async () => {
    const { client, calls } = fakeClient({
      rpc: { data: CERTIFICATE.code, error: null },
    });
    await expect(unlockCertificate(client, CERTIFICATE)).resolves.toBe(
      CERTIFICATE.code,
    );
    expect((calls[0] as unknown[])[0]).toBe("unlock_certificate");
  });

  it("lit le mode de paiement", async () => {
    const { client } = fakeClient({
      rpc: { data: { mode: "test", tester: true }, error: null },
    });
    const config = await fetchPaymentConfig(client);
    expect(config).toEqual({ mode: "test", tester: true });
    expect(canPay(config)).toBe(true);
    expect(canPay({ mode: "test", tester: false })).toBe(false);
    expect(canPay({ mode: "off", tester: true })).toBe(false);
    expect(canPay({ mode: "live", tester: false })).toBe(true);
  });

  it("crée un paiement sans envoyer de montant", async () => {
    const { client, calls } = fakeClient({
      rpc: {
        data: {
          status: "created",
          id: "p1",
          offer: "certificate",
          currency: "GNF",
          amount: 22000,
          provider: "test",
        },
        error: null,
      },
    });
    const result = await createPayment(
      client,
      "certificate",
      "GNF",
      "GN",
      CERTIFICATE,
    );
    expect(result).toEqual({
      status: "created",
      payment: { id: "p1", amount: 22000, currency: "GNF", test: true },
    });
    expect(calls[0]).toEqual([
      "create_payment",
      {
        p_offer: "certificate",
        p_currency: "GNF",
        p_country: "GN",
        p_certificate: expect.objectContaining({
          code: CERTIFICATE.code,
        }) as unknown,
      },
    ]);
  });

  it("paiement fermé : erreur dédiée", async () => {
    const { client } = fakeClient({
      rpc: { data: null, error: { code: "P0004", message: "fermé" } },
    });
    await expect(
      createPayment(client, "monthly", "XOF", "SN", null),
    ).rejects.toBeInstanceOf(PaymentClosedError);
  });

  it("simule l'issue d'un paiement", async () => {
    const { client, calls } = fakeClient({
      rpc: { data: "paid", error: null },
    });
    await expect(simulatePayment(client, "p1", true)).resolves.toBe("paid");
    expect(calls[0]).toEqual([
      "simulate_payment",
      { p_id: "p1", p_success: true },
    ]);
  });
});
