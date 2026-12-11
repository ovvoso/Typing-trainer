import { describe, expect, it } from "vitest";
import { explainAuthError, passwordProblem } from "./auth";

class FakeAuthError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

describe("mot de passe", () => {
  it("demande 8 caractères, des lettres et des chiffres", () => {
    expect(passwordProblem("abc1")?.fr).toMatch(/au moins 8/);
    expect(passwordProblem("abcdefgh")?.fr).toMatch(/lettre et un chiffre/);
    expect(passwordProblem("12345678")?.fr).toMatch(/lettre et un chiffre/);
    expect(passwordProblem("clavier2026")).toBeNull();
    expect(passwordProblem("éléphant9")).toBeNull();
    expect(passwordProblem("a1".repeat(40))?.en).toMatch(/at most 72/);
  });
});

describe("erreurs de connexion", () => {
  it("traduit les erreurs connues, par code ou par message", () => {
    expect(
      explainAuthError(new FakeAuthError("x", "invalid_credentials")).message
        .fr,
    ).toBe("E-mail ou mot de passe incorrect.");
    expect(
      explainAuthError(new FakeAuthError("Invalid login credentials")).message
        .fr,
    ).toBe("E-mail ou mot de passe incorrect.");
    expect(
      explainAuthError(new FakeAuthError("Email not confirmed")).code,
    ).toBe("email_not_confirmed");
    expect(
      explainAuthError(new FakeAuthError("User already registered")).code,
    ).toBe("user_already_exists");
    expect(
      explainAuthError(new FakeAuthError("x", "over_email_send_rate_limit"))
        .message.fr,
    ).toMatch(/Trop de demandes/);
  });

  it("garde un message général pour le reste", () => {
    expect(explainAuthError(new Error("boom")).message.fr).toBe(
      "Une erreur est survenue. Réessaie.",
    );
    expect(explainAuthError("nimporte").message.fr).toBe(
      "Une erreur est survenue. Réessaie.",
    );
  });
});
