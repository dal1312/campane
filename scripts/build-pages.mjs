// Costruisce la versione statica (per GitHub Pages) in dist/pages.
// Uso: npm run build:pages   (BASE_PATH=/nome-repo/ di default: /campane/)
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, copyFileSync } from "node:fs";

const base = process.env.BASE_PATH ?? "/campane/";
const run = spawnSync("npx", ["vite", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, STATIC: "1", BASE_PATH: base },
});
if (run.status !== 0) process.exit(run.status ?? 1);
const from = ["dist/client", ".output/public"].find((dir) => existsSync(dir));
if (!from) throw new Error("Cartella della build non trovata (dist/client)");
rmSync("dist/pages", { recursive: true, force: true });
mkdirSync("dist/pages", { recursive: true });
cpSync(from, "dist/pages", { recursive: true });
if (!existsSync("dist/pages/index.html")) {
  for (const name of ["_shell.html", "index/index.html"]) {
    if (existsSync(`dist/pages/${name}`)) copyFileSync(`dist/pages/${name}`, "dist/pages/index.html");
  }
}
if (!existsSync("dist/pages/index.html")) throw new Error("index.html non generato");
copyFileSync("dist/pages/index.html", "dist/pages/404.html");
console.log("Sito statico pronto in dist/pages");
