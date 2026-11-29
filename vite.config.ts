/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const THEME_COLOR = "#0f1114";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Application installable et utilisable hors ligne (https://vite-pwa-org.netlify.app).
    VitePWA({
      // La mise à jour est proposée, jamais imposée : un rechargement
      // automatique pourrait interrompre une partie en cours.
      registerType: "prompt",
      includeAssets: ["favicon.ico", "apple-touch-icon-180x180.png"],
      manifest: {
        name: "Frappe — Entraînement au clavier",
        short_name: "frappe",
        description:
          "Apprends à taper vite et sans regarder : leçons AZERTY, entraînement libre et statistiques.",
        lang: "fr",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: THEME_COLOR,
        theme_color: THEME_COLOR,
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Tout le nécessaire est mis en cache à l'installation : l'app
        // fonctionne ensuite sans connexion.
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
