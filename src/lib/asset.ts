/**
 * Indirizzo di un file della cartella public/. Funziona sia alla radice del sito
 * sia in una sottocartella (per esempio GitHub Pages: /campane/).
 */
export function asset(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
