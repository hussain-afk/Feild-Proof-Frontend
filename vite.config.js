import { fileURLToPath } from "node:url";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { theme, getThemeVars } from "./src/config/theme.js";

const themeCss = `:root{${Object.entries(getThemeVars())
  .map(([name, value]) => `${name}:${value}`)
  .join(";")}}`;

const htmlTokens = {
  __THEME_COLOR__: theme.tailwind.white,
  __PV_PAGE__: theme.marketing.page,
  __PV_INK__: theme.marketing.ink,
  __PV_NOSCRIPT_MUTED__: theme.marketing.noscriptMuted,
  __PV_NOSCRIPT_STRONG__: theme.marketing.noscriptStrong,
  __PV_ERROR_PAGE_BG__: theme.errorPage.bg,
  __PV_ERROR_PAGE_TEXT__: theme.errorPage.text,
  __PV_ERROR_PAGE_ACCENT__: theme.errorPage.accent,
  __PV_ERROR_PAGE_ACCENT2__: theme.errorPage.accent2,
  __PV_ERROR_PAGE_MUTED__: theme.errorPage.muted,
  __PV_ERROR_PAGE_ACCENT_HOVER__: theme.errorPage.accentHover,
};

// Static HTML (index.html / 404.html) ke colors theme.js se inject karta hai.
const themeHtml = () => ({
  name: "proovix-theme-html",
  transformIndexHtml(html) {
    let out = html;
    for (const [token, value] of Object.entries(htmlTokens)) {
      out = out.split(token).join(value);
    }
    return {
      html: out,
      // Sirf app shell (index.html) ko runtime CSS vars chahiye; 404 static hai.
      tags: out.includes('id="root"')
        ? [
            {
              tag: "style",
              attrs: { id: "proovix-theme-vars" },
              children: themeCss,
              injectTo: "head",
            },
          ]
        : [],
    };
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    themeHtml(),
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
    VitePWA({
      registerType: "autoUpdate",
      // SW registration src/pwa.js se hoti hai (update checks ke saath).
      injectRegister: null,
      includeAssets: ["favicon.png", "apple-touch-icon.png", "icons/*.png"],
      manifest: {
        id: "/",
        name: "Proovix - Field Work Verification",
        short_name: "Proovix",
        description:
          "Proovix field work verification: GPS check-in, photo proof, task approval and team management.",
        theme_color: theme.tailwind.white,
        background_color: theme.marketing.page,
        display: "standalone",
        orientation: "any",
        start_url: "/",
        scope: "/",
        lang: "en",
        categories: ["business", "productivity", "utilities"],
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,

        // index.html precache NAHI karte. Purana SW cached HTML serve kar ke
        // naya UI chhupa deta tha. HTML hamesha network se aayega.
        globPatterns: ["**/*.{js,css,ico,png,svg,woff2}"],
        navigateFallback: null,

        runtimeCaching: [
          // Page navigations - network first, offline par cached copy.
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "proovix-pages",
              networkTimeoutSeconds: 4,
            },
          },
          // API - hamesha network (cache nahi)
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith("/api") ||
              url.hostname.includes("onrender.com"),
            handler: "NetworkOnly",
          },
          // Hashed JS/CSS chunks - cache first (filename badalne par miss)
          {
            urlPattern: ({ request }) =>
              request.destination === "script" ||
              request.destination === "style",
            handler: "CacheFirst",
            options: {
              cacheName: "proovix-static-assets",
              expiration: {
                maxEntries: 64,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        notFound: fileURLToPath(new URL("./404.html", import.meta.url)),
      },
    },
  },
});
