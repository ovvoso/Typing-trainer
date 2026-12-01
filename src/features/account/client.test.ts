import { afterEach, describe, expect, it } from "vitest";
import { clearAuthCallback, readAuthCallback } from "./client";

function visit(path: string) {
  window.history.replaceState(null, "", path);
}

describe("retour d'un lien de connexion", () => {
  afterEach(() => {
    visit("/");
  });

  it("ignore une adresse normale et la navigation par fragment", () => {
    visit("/#/reglages");
    expect(readAuthCallback()).toBeNull();
  });

  it("détecte le code du flux PKCE", () => {
    visit("/?code=abc#/reglages");
    expect(readAuthCallback()).toEqual({ error: null, recovery: false });
  });

  it("détecte la session du flux implicite", () => {
    visit("/#access_token=abc&refresh_token=def&type=magiclink");
    expect(readAuthCallback()).toEqual({ error: null, recovery: false });
  });

  it("reconnaît un lien de réinitialisation du mot de passe", () => {
    visit("/#access_token=abc&refresh_token=def&type=recovery");
    expect(readAuthCallback()).toEqual({ error: null, recovery: true });
  });

  it("nettoie les jetons du fragment", () => {
    visit("/#access_token=abc&refresh_token=def");
    clearAuthCallback();
    expect(window.location.hash).toBe("");
  });

  it("récupère l'erreur (requête ou fragment)", () => {
    visit("/?error=access_denied&error_description=Link+expired");
    expect(readAuthCallback()).toEqual({
      error: "Link expired",
      recovery: false,
    });
    visit("/#error=access_denied&error_description=Other");
    expect(readAuthCallback()).toEqual({ error: "Other", recovery: false });
  });

  it("nettoie l'adresse en gardant l'onglet", () => {
    visit("/?code=abc&keep=1#/reglages");
    clearAuthCallback();
    expect(window.location.search).toBe("?keep=1");
    expect(window.location.hash).toBe("#/reglages");
  });
});
