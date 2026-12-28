// Prova locale del sito statico: http://127.0.0.1:4321/campane/  (dopo npm run build:pages)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const base = process.env.BASE_PATH ?? "/campane/";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg" };
createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x").pathname;
  if (!url.startsWith(base)) { res.writeHead(302, { Location: base }); res.end(); return; }
  let rel = normalize(decodeURIComponent(url.slice(base.length))).replace(/^(\.\.[/\\])+/, "");
  if (!rel || rel === ".") rel = "index.html";
  else if (rel.endsWith("/") || rel.endsWith("\\")) rel += "index.html";
  try {
    const data = await readFile(join("dist/pages", rel));
    res.writeHead(200, { "Content-Type": types[extname(rel)] ?? "application/octet-stream" });
    res.end(data);
  } catch {
    const data = await readFile("dist/pages/404.html");
    res.writeHead(404, { "Content-Type": types[".html"] });
    res.end(data);
  }
}).listen(4321, "127.0.0.1", () => console.log(`http://127.0.0.1:4321${base}`));
