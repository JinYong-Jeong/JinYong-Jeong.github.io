import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { localPersona } from "./scripts/persona-preview.mjs";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://jinyong-jeong.github.io",
  devToolbar: { enabled: false },
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      theme: "github-dark",
      wrap: true
    }
  },
  vite: {
    ssr: { external: ["sharp"] },
    // Only the home-page book imports Three.js. Keep the renderer and math/geometry separate.
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.endsWith("/three/build/three.core.js")) return "folio-core";
          }
        }
      }
    },
    plugins: [tailwindcss(), localPersona()]
  }
});
