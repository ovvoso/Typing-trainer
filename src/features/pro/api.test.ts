import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Certificate } from "../certificate/certificate";
import {
  fetchProStatus,
  ProRequiredError,
  ProUnavailableError,
  redeemPromo,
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
  it("lit l'abonnement et les certificats débloqués", async () => {
    const { client } = fakeClient({
      access: { data: { pro_until: "2027-01-01T00:00:00Z" }, error: null },
      certificates: { data: [{ code: "FRP-AAAA-BBBB" }], error: null },
    });
    const status = await fetchProStatus(client, "u1");
    expect(status.proUntil).toBe(Date.parse("2027-01-01T00:00:00Z"));
    expect([...status.certificates]).toEqual(["FRP-AAAA-BBBB"]);
  });

  it("sans abonnement : aucune date de fin", async () => {
    const { client } = fakeClient({});
    const status = await fetchProStatus(client, "u1");
    expect(status.proUntil).toBeNull();
    expect(status.certificates.size).toBe(0);
  });

  it("serveur sans Pro : erreur dédiée", async () => {
    const { client } = fakeClient({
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
});
