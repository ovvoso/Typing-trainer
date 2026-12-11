import { describe, expect, it } from "vitest";
import {
  cleanName,
  defaultName,
  NAME_MAX_LENGTH,
  profileFromUser,
} from "./profile";

describe("profil", () => {
  it("prend le début de l'e-mail comme nom par défaut", () => {
    expect(defaultName("awa.ba@mail.com")).toBe("Awa Ba");
    expect(defaultName("thiernomaadjous@gmail.com")).toBe("Thiernomaadjous");
    expect(defaultName("élodie_92@mail.fr")).toBe("Élodie");
    expect(defaultName("1234@mail.fr")).toBe("Joueur");
    expect(
      profileFromUser({ email: "sow@mail.sn", user_metadata: {} }),
    ).toEqual({ name: "Sow", named: false, avatarUrl: null });
  });

  it("lit le nom et la photo enregistrés", () => {
    expect(
      profileFromUser({
        email: "sow@mail.sn",
        user_metadata: {
          display_name: "Thierno",
          avatar_url: "https://x.supabase.co/a.webp?v=1",
        },
      }),
    ).toEqual({
      name: "Thierno",
      named: true,
      avatarUrl: "https://x.supabase.co/a.webp?v=1",
    });
  });

  it("ignore des métadonnées invalides", () => {
    expect(
      profileFromUser({
        email: "sow@mail.sn",
        user_metadata: { display_name: 42, avatar_url: "" },
      }),
    ).toEqual({ name: "Sow", named: false, avatarUrl: null });
  });

  it("nettoie le nom saisi", () => {
    expect(cleanName("  Sow   Thierno  ")).toBe("Sow Thierno");
    expect(cleanName("x".repeat(100))).toHaveLength(NAME_MAX_LENGTH);
  });
});
