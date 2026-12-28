import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/** Versione statica (solo file, nessun server): si può mettere su GitHub Pages, Netlify, Cloudflare Pages. */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  build: { outDir: "dist-static" },
  plugins: [
    tailwindcss(),
    tanstackStart({ spa: { enabled: true, prerender: { outputPath: "/index.html", crawlLinks: false } } }),
    viteReact(),
  ],
});
