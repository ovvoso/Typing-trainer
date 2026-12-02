import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout (https://playwright.dev/docs/test-configuration) sur
 * un build de production (service worker compris), comptes activés grâce à
 * `.env.e2e`. Le serveur Supabase est simulé dans chaque test.
 */
const PORT = 4173;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    locale: "fr-FR",
    timezoneId: "Africa/Dakar",
    trace: "retain-on-failure",
  },
  projects: [
    // Chromium complet (nouveau mode sans fenêtre) : notifications comprises.
    {
      name: "ordinateur",
      use: { ...devices["Desktop Chrome"], channel: "chromium" },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chromium" } },
  ],
  webServer: {
    command: `npm run build:e2e && npx vite preview --outDir dist-e2e --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});
