import { expect, open, test, typeShownText } from "./fixtures";

test("l'anglais se choisit dans Réglages et reste choisi", async ({
  page,
}, info) => {
  await open(page, "#/reglages");
  await page.getByRole("radio", { name: "English" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Settings" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const nav = page.getByRole("navigation", { name: "Sections" });
  if (info.project.name === "mobile") {
    await expect(nav.getByRole("link", { name: "Lessons" })).toBeVisible();
    await expect(
      nav.getByRole("button", { name: "More", exact: true }),
    ).toBeVisible();
  } else {
    await expect(nav.getByRole("link", { name: "Leagues" })).toBeVisible();
  }

  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Settings" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "Français" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Réglages" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});

test.describe("navigateur en anglais", () => {
  test.use({ locale: "en-US" });

  test("l'app s'ouvre en anglais sans réglage", async ({ page }) => {
    await open(page, "#/lecons");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { level: 1, name: "Lessons" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "The home row keys" }),
    ).toBeVisible();
  });
});

test.describe("première visite", () => {
  test.use({ welcomed: false, handsDone: false });

  test("l'accueil passe en anglais", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: "English" }).click();
    await expect(
      page.getByText("Learn to type fast without looking at the keyboard."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Get started" }).click();
    await expect(
      page.getByRole("heading", { name: "Hands that look like yours" }),
    ).toBeVisible();
    await expect(page.getByRole("radio", { name: "A woman" })).toBeVisible();
  });
});

test.describe("en anglais", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("frappe.locale", "en");
    });
  });

  test("une leçon se joue de bout en bout", async ({ page }) => {
    await open(page, "#/lecons");
    await expect(
      page.getByRole("heading", { level: 1, name: "Lessons" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /^Lesson 2 of \d+: Index fingers: f and j/ })
      .click();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Let's go" }).click();
    await expect(page.getByText("start typing to begin")).toBeVisible();

    await typeShownText(page);

    await expect(
      page.getByRole("heading", { name: /Perfect|Lesson complete/ }),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: /out of 3$/ })).toBeVisible();
    await expect(page.getByText("The next lesson is unlocked.")).toBeVisible();
  });

  test("l'entraînement affiche ses options", async ({ page }) => {
    await open(page, "#/entrainement");
    await expect(page.getByRole("radio", { name: "Time" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Punctuation" }),
    ).toBeVisible();
  });

  test("stats, badges, ligues, révision et coach sont en anglais", async ({
    page,
  }) => {
    for (const [hash, heading] of [
      ["#/statistiques", "Stats"],
      ["#/badges", "Badges"],
      ["#/ligues", "Leagues"],
      ["#/coach", "Coach Clac"],
    ] as const) {
      await open(page, hash);
      await expect(
        page.getByRole("heading", { level: 1, name: heading }),
      ).toBeVisible();
    }
    await open(page, "#/statistiques");
    await expect(page.getByText("average speed")).toBeVisible();
    await open(page, "#/badges");
    await expect(page.getByText("First lesson", { exact: true })).toBeVisible();
    await open(page, "#/coach");
    await expect(page.getByText("Your first report is coming")).toBeVisible();
    await open(page, "#/revision");
    await expect(
      page.getByRole("heading", { level: 1, name: "Nothing to review" }),
    ).toBeVisible();
  });

  test("compte, Pro, certificat, garde-robe et 404 sont en anglais", async ({
    page,
  }) => {
    await open(page, "#/profil");
    await expect(
      page.getByRole("heading", { level: 1, name: "Create your profile" }),
    ).toBeVisible();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await open(page, "#/pro");
    await expect(page.getByRole("heading", { name: "Plans" })).toBeVisible();
    await expect(page.getByText("Always free")).toBeVisible();
    await open(page, "#/certificat");
    await expect(
      page.getByRole("heading", { level: 1, name: "Certified speed test" }),
    ).toBeVisible();
    await open(page, "#/clac");
    await expect(
      page.getByRole("heading", { level: 1, name: "Clac's wardrobe" }),
    ).toBeVisible();
    await open(page, "#/introuvable");
    await expect(
      page.getByRole("heading", { level: 1, name: "This page has flown away" }),
    ).toBeVisible();
  });
});
