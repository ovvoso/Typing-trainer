import { describe, expect, it } from "vitest";
import {
  imageFileName,
  parseSolidShadow,
  rotationOf,
} from "./certificateImage";
import { shareMessage } from "./share";

const CERTIFICATE = {
  name: "Ada",
  wpm: 62,
  accuracy: 97,
  date: 0,
  code: "FRP-ABCD-EFGH",
};

describe("image et partage du certificat", () => {
  it("nomme le fichier d'après le code", () => {
    expect(imageFileName("FRP-ABCD-EFGH")).toBe(
      "certificat-frappe-FRP-ABCD-EFGH.png",
    );
  });

  it("lit une ombre pleine, et seulement elle", () => {
    expect(parseSolidShadow("rgb(236, 217, 164) 0px 3.75px 0px 0px")).toEqual({
      color: "rgb(236, 217, 164)",
      x: 0,
      y: 3.75,
    });
    expect(parseSolidShadow("none")).toBeNull();
    expect(
      parseSolidShadow("rgba(0, 0, 0, 0.18) 0px 12px 36px 0px"),
    ).toBeNull();
  });

  it("retrouve l'angle d'une rotation CSS", () => {
    const angle = (-4 * Math.PI) / 180;
    const matrix = `matrix(${String(Math.cos(angle))}, ${String(Math.sin(angle))}, ${String(-Math.sin(angle))}, ${String(Math.cos(angle))}, 0, 0)`;
    expect(rotationOf(matrix)).toBeCloseTo(angle);
    expect(rotationOf("matrix(1, 0, 0, 1, -28, 0)")).toBe(0);
    expect(rotationOf("none")).toBe(0);
  });

  it("accompagne l'image d'un message avec le lien", () => {
    expect(shareMessage(CERTIFICATE, "https://frappe/decouvrir/")).toBe(
      "J'ai obtenu mon certificat de vitesse de frappe : 62 mots par minute, 97 % de précision (niveau Avancé). Et toi, tu tapes à combien ? https://frappe/decouvrir/",
    );
  });

  it("écrit le message en anglais", () => {
    expect(shareMessage(CERTIFICATE, "https://frappe/", "en")).toBe(
      "I earned my typing speed certificate: 62 words per minute, 97% accuracy (Advanced level). How fast do you type? https://frappe/",
    );
  });
});
