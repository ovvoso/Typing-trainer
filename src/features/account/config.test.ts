import { describe, expect, it } from "vitest";
import { isEmail, isOtpCode, readAccountConfig } from "./config";

describe("configuration des comptes", () => {
  it("désactive les comptes sans variables", () => {
    expect(readAccountConfig({})).toBeNull();
    expect(
      readAccountConfig({ VITE_SUPABASE_URL: "https://x.supabase.co" }),
    ).toBeNull();
  });

  it("exige une adresse HTTPS valide", () => {
    const key = { VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" };
    expect(
      readAccountConfig({ ...key, VITE_SUPABASE_URL: "http://x.supabase.co" }),
    ).toBeNull();
    expect(
      readAccountConfig({ ...key, VITE_SUPABASE_URL: "pas une url" }),
    ).toBeNull();
    expect(
      readAccountConfig({
        ...key,
        VITE_SUPABASE_URL: " https://x.supabase.co ",
      }),
    ).toEqual({
      url: "https://x.supabase.co",
      publishableKey: "sb_publishable_x",
    });
  });

  it("valide l'e-mail et le code", () => {
    expect(isEmail("a@b.co")).toBe(true);
    expect(isEmail("a@b")).toBe(false);
    expect(isOtpCode("123456")).toBe(true);
    expect(isOtpCode("12a456")).toBe(false);
    expect(isOtpCode("123")).toBe(false);
  });
});
