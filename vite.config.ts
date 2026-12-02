/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const THEME_COLOR = "#ffffff";

/** Adresse publique du site (liens canoniques, aperçus, sitemap). */
const SITE_URL = (
  process.env.SITE_URL ?? "https://typing-trainer-9pg.pages.dev"
).replace(/\/$/, "");

/** Pages publiques, à indexer. L'app vit à la racine (adresses en `#/…`). */
const PUBLIC_PAGES = ["/", "/decouvrir/"];

/**
 * Référencement : remplace `%SITE_URL%` dans les pages HTML et produit
 * robots.txt et sitemap.xml (https://www.sitemaps.org/protocol.html).
 */
function seo(): Plugin {
  return {
    name: "frappe-seo",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replaceAll("%SITE_URL%", SITE_URL),
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      });
      const urls = PUBLIC_PAGES.map(
        (page) => `  <url><loc>${SITE_URL}${page}</loc></url>`,
      ).join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    seo(),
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
      // Service worker écrit à la main (src/sw/sw.ts) : cache hors ligne et
      // rappels d'entraînement.
      strategies: "injectManifest",
      srcDir: "src/sw",
      filename: "sw.ts",
      injectManifest: {
        // Tout le nécessaire est mis en cache à l'installation : l'app
        // fonctionne ensuite sans connexion.
        globPatterns: [
          "**/*.{js,css,html,svg,png,ico}",
          // Polices : seulement les alphabets latins (les autres ne sont
          // téléchargées que si une page en a besoin).
          "**/*-latin-wght-normal-*.woff2",
          "**/*-latin-ext-wght-normal-*.woff2",
          // Certificat : titres, nom en italique et signature.
          "**/fraunces-latin-wght-italic-*.woff2",
          "**/great-vibes-latin-400-normal-*.woff2",
        ],
        // La bibliothèque des comptes n'est pas préchargée : elle n'est
        // téléchargée (puis gardée en cache) qu'à la première connexion.
        // L'image d'aperçu (réseaux sociaux) et les pages servies par
        // l'hébergeur (introuvable, maintenance) ne servent pas à l'app.
        globIgnores: [
          "**/supabase-*.js",
          "og-image.png",
          "404.html",
          "maintenance.html",
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      // L'app, la page de présentation publique et la page introuvable
      // (HTML et CSS seulement).
      input: {
        index: fileURLToPath(new URL("index.html", import.meta.url)),
        notFound: fileURLToPath(new URL("404.html", import.meta.url)),
        decouvrir: fileURLToPath(
          new URL("decouvrir/index.html", import.meta.url),
        ),
      },
      output: {
        // Nom stable pour le morceau chargé à la demande (voir globIgnores).
        manualChunks: (id) =>
          id.includes("node_modules/@supabase/") ? "supabase" : undefined,
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
