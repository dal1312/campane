import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// STATIC=1 costruisce un sito statico (GitHub Pages e simili); senza, resta la build per Vercel.
const STATIC = process.env.STATIC === "1";
const BASE = process.env.BASE_PATH ?? "/";

export default defineConfig(({ command, isPreview }) => ({
  base: STATIC ? BASE : "/",
  server: {
    host: "127.0.0.1",
    port: 4320,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 8081,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackStart(STATIC ? { spa: { enabled: true, prerender: { outputPath: "/index", crawlLinks: false } } } : {}),
    ...(!STATIC && (command === "build" || isPreview) ? [nitro({ preset: "vercel" })] : []),
    viteReact(),
  ],
}));
