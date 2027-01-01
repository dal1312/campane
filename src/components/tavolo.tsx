import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOWLS, bowlFrequency, damp, setAmbient, setPitchScale, setWater, startRub, startWater, stopRub, strike, unlock, updateRub, type BowlId } from "@/lib/bowls";
import { TableScene } from "@/components/stage-3d";

const PREFS_KEY = "campane-prefs";
const SCALES: Record<string, number> = { profondo: 0.42, grave: 0.5, telefono: 0.7, "432": 1, note: 0 };
/** Due file: dalla più grave alla più acuta, come sul tavolo di chi suona. */
const ROWS: BowlId[][] = [
  ["ultabati", "jambati", "lingam", "naga"],
  ["thadobati", "manipuri", "mani"],
];
const MIN_GAP_MS = 220;
const BATTENTI: [string, string][] = [["nessuno", "Senza"], ["feltro", "Feltro"], ["legno", "Legno"], ["morbido", "Morbido"]];
const TONI: [string, string][] = [["profondo", "Profondo"], ["grave", "Grave"], ["telefono", "Telefono"], ["432", "432 Hz"], ["note", "Sette note"]];

/** Ritmo 0 = molto lento, 100 = veloce: da un colpo ogni ~9 s a uno ogni ~0,35 s. */
const intervalFor = (rhythm: number) => 9000 * Math.pow(0.35 / 9, rhythm / 100);

/** Acqua che segue il suono vero della campana: onde dal centro e riflesso che oscilla finché la campana risuona. */
export function Tavolo() {
  const [rhythm, setRhythm] = useState(35);
  const [repeat, setRepeat] = useState(false);
  const [lit, setLit] = useState<Record<string, number>>({});
  const [scale, setScale] = useState(0.5);
  const [filled, setFilled] = useState(false);
  const [stream, setStream] = useState(false);
  const [panel, setPanel] = useState<"ritmo" | "tono" | "battente" | null>(null);
  const [battente, setBattente] = useState("feltro");
  const [tono, setTono] = useState("grave");
  const last = useRef(new Map<BowlId, number>());
  const pattern = useRef<BowlId[]>([]);
  const rhythmRef = useRef(rhythm);
  rhythmRef.current = rhythm;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const parsed = raw ? (JSON.parse(raw) as { tono?: string; tavoloBattente?: string; battente?: string }) : {};
      const saved = parsed.tono;
      const chosen = parsed.tavoloBattente ?? parsed.battente;
      if (chosen && BATTENTI.some(([name]) => name === chosen)) setBattente(chosen);
      if (saved && saved in SCALES) {
        setScale(SCALES[saved]!);
        setTono(saved);
      }
      const level = raw ? (JSON.parse(raw) as { waterLevel?: unknown }).waterLevel : undefined;
      if (typeof level === "number" && Number.isFinite(level)) setWater(Math.max(0, Math.min(100, level)) / 100);
    } catch {
      /* preferenze non leggibili: resta "Grave" */
    }
  }, []);
  useEffect(() => {
    setPitchScale(scale);
  }, [scale]);

  const play = useCallback((id: BowlId, level: number, angle = 0.5, remember = true) => {
    const now = performance.now();
    if (now - (last.current.get(id) ?? 0) < MIN_GAP_MS) return;
    last.current.set(id, now);
    void unlock();
    strike(id, level, 0, angle, level > 0.8 ? "bordo" : "pancia");
    setLit((state) => ({ ...state, [id]: now }));
    if (remember) {
      pattern.current = [...pattern.current.slice(-7), id];
    }
  }, []);

  // Ripeti: rifà l'ultima frase suonata (o sale sulle campane) al ritmo scelto, con piccole variazioni.
  useEffect(() => {
    if (!repeat) return;
    let step = 0;
    let timer = 0;
    const tick = () => {
      const phrase = pattern.current.length ? pattern.current : ROWS.flat();
      const id = phrase[step % phrase.length]!;
      step += 1;
      play(id, 0.45 + Math.random() * 0.35, Math.random() * Math.PI * 2, false);
      timer = window.setTimeout(tick, intervalFor(rhythmRef.current) * (0.85 + Math.random() * 0.3));
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [repeat, play]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const n = Number(event.key);
      const bowl = Number.isInteger(n) && n >= 1 && n <= BOWLS.length ? BOWLS[n - 1] : undefined;
      if (bowl) play(bowl.id, 0.7, Math.random() * Math.PI * 2);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play]);

  const toggleStream = () => {
    const next = !stream;
    setStream(next);
    void unlock();
    try {
      setAmbient(next ? "acqua" : "nessuno");
      startWater();
    } catch {
      /* uscita audio non disponibile */
    }
  };

  const strikeAt = useCallback((id: BowlId, level: number, angle: number) => play(id, level, angle), [play]);
  const slideTo = useCallback((id: BowlId) => play(id, 0.4 + Math.random() * 0.25, Math.random() * Math.PI * 2), [play]);

  const chooseTono = (name: string) => {
    setTono(name);
    setScale(SCALES[name]!);
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const prefs = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, tono: name }));
    } catch {
      /* preferenze non salvabili: la scelta vale solo per ora */
    }
  };

  const chooseBattente = (name: string) => {
    setBattente(name);
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const prefs = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, tavoloBattente: name }));
    } catch {
      /* preferenze non salvabili: la scelta vale solo per ora */
    }
  };

  const hzLabel = (id: BowlId) => {
    const bowl = BOWLS.find((item) => item.id === id)!;
    return Math.round(bowlFrequency(bowl, scale));
  };

  return (
    <main className="tavolo">
      <style>{CSS}</style>
      <h1 className="tv-sr">Tutte le campane</h1>
      <Link to="/" className="tv-back" aria-label="Torna alle campane">
        ←
      </Link>
      <TableScene filled={filled} lit={lit} hz={hzLabel} onStrike={strikeAt} onSlide={slideTo} onRubStart={(id) => { void unlock(); startRub(id); }} onRub={updateRub} onRubEnd={() => stopRub()} mallet={battente === "nessuno" ? null : (battente as "legno" | "feltro" | "morbido")} />
      {panel === "ritmo" ? (
        <label className="tv-rhythm">
          <span>Ritmo</span>
          <input
            type="range"
            min={0}
            max={100}
            value={rhythm}
            onChange={(event) => setRhythm(Number(event.target.value))}
            aria-label="Ritmo: da lento a veloce"
          />
          <em>{(intervalFor(rhythm) / 1000).toFixed(1)} s</em>
        </label>
      ) : null}
      <footer className="tv-bar" title="Tocca per suonare · scorri il dito sulle campane per un arpeggio · trascina sul tavolo per girare, pizzica per avvicinare · tasti 1–7">
        <button type="button" className={panel === "ritmo" ? "tv-btn on" : "tv-btn"} aria-pressed={panel === "ritmo"} aria-label="Ritmo" title="Ritmo" onClick={() => setPanel((v) => (v === "ritmo" ? null : "ritmo"))}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 21 10 3h4l2 18z"/><path d="M12 17 16 8"/></svg>
        </button>
        <span className="tv-slot">
        {panel === "tono" ? (
          <div className="tv-menu" role="radiogroup" aria-label="Tono delle campane">
            {TONI.map(([name, label]) => (
              <button key={name} type="button" role="radio" aria-checked={tono === name} className={tono === name ? "tv-chip on" : "tv-chip"} onClick={() => chooseTono(name)}>
                {label}
              </button>
            ))}
          </div>
        ) : null}
        <button type="button" className={panel === "tono" ? "tv-btn on" : "tv-btn"} aria-pressed={panel === "tono"} aria-label="Tono delle campane" title="Tono" onClick={() => setPanel((v) => (v === "tono" ? null : "tono"))}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>
        </button>
        </span>
        <span className="tv-slot">
        {panel === "battente" ? (
          <div className="tv-menu" role="radiogroup" aria-label="Battacchio">
            {BATTENTI.map(([name, label]) => (
              <button key={name} type="button" role="radio" aria-checked={battente === name} className={battente === name ? "tv-chip on" : "tv-chip"} onClick={() => { chooseBattente(name); setPanel(null); }}>
                {label}
              </button>
            ))}
          </div>
        ) : null}
        <button type="button" className={panel === "battente" ? "tv-btn on" : "tv-btn"} aria-pressed={panel === "battente"} aria-label="Battacchio" title="Battacchio" onClick={() => setPanel((v) => (v === "battente" ? null : "battente"))}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 4 6 6" /><path d="m17 7-9.5 9.5" /><rect x="3" y="14" width="7" height="7" rx="2" transform="rotate(-45 6.5 17.5)" /></svg>
        </button>
        </span>
        <button type="button" className={repeat ? "tv-btn on" : "tv-btn"} aria-pressed={repeat} aria-label={repeat ? "Ferma la ripetizione" : "Ripeti"} title={repeat ? "Ferma" : "Ripeti"} onClick={() => setRepeat((v) => !v)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>
        </button>
        <button type="button" className={filled ? "tv-btn on" : "tv-btn"} aria-pressed={filled} aria-label={filled ? "Svuota le campane" : "Riempi le campane d'acqua"} title={filled ? "Svuota" : "Riempi"} onClick={() => setFilled((v) => !v)}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>
        </button>
        <button type="button" className={stream ? "tv-btn on" : "tv-btn"} aria-pressed={stream} aria-label="Suono d'acqua" title="Acqua" onClick={toggleStream}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>
        </button>
        <button type="button" className="tv-btn" aria-label="Silenzio" title="Silenzio" onClick={() => BOWLS.forEach((item) => damp(item.id))}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>
        </button>
      </footer>
    </main>
  );
}

const CSS = `
.tavolo{position:relative;--g:#e9c37e;--mu:#9a948c;--c:#151318;height:100dvh;display:flex;flex-direction:column;color:#f5efe4;font-family:var(--font-sans,Outfit,system-ui,sans-serif);
  background:#000;user-select:none;-webkit-user-select:none}
.tv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.tv-back{position:absolute;z-index:3;top:0.5rem;left:0.5rem;display:inline-flex;align-items:center;justify-content:center;width:2.75rem;height:2.75rem;color:var(--g);text-decoration:none;font-size:1.375rem;border-radius:50%;background:rgba(0,0,0,.45)}
.tv-back:focus-visible{outline:2px solid var(--g)}
.tv-stage{position:relative;flex:1;min-height:0;overflow:hidden}
.tv-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer}
.tv-tip{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;pointer-events:none;white-space:nowrap;opacity:0;transition:opacity .35s;text-shadow:0 0 0.5rem #000,0 0 1rem #000}
.tv-tip.on{opacity:1;transition:opacity .08s}
.tv-tip strong{font:600 1.25rem var(--font-display,"Cormorant Garamond",serif);color:#f5efe4}
.tv-tip em{font-style:normal;font-size:0.8125rem;color:var(--mu)}
.tv-broken{position:absolute;inset:0;display:grid;place-items:center;margin:0;color:var(--mu)}
.tv-bar{display:flex;align-items:center;justify-content:center;gap:0.5rem;padding:0.25rem 0.75rem calc(0.25rem + env(safe-area-inset-bottom));background:#000;touch-action:auto}
.tv-rhythm{position:absolute;z-index:3;left:50%;bottom:3.75rem;transform:translateX(-50%);width:min(24rem,calc(100% - 1.5rem));display:flex;align-items:center;gap:0.75rem;padding:0.25rem 0.875rem;border-radius:0.875rem;background:rgba(21,19,24,.5);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 0 0 1px #ffffff14}
.tv-rhythm span{font-size:0.6875rem;letter-spacing:.18em;text-transform:uppercase;color:var(--g)}
.tv-rhythm input{flex:1;accent-color:var(--g);height:2.75rem;cursor:pointer}
.tv-rhythm em{font-style:normal;color:var(--mu);min-width:3rem;text-align:right;font-size:0.8125rem}
.tv-slot{position:relative;display:inline-flex}
.tv-menu{position:absolute;z-index:4;left:50%;bottom:calc(100% + 0.5rem);transform:translateX(-50%);display:flex;flex-direction:column;gap:0.125rem;padding:0.25rem;border-radius:0.875rem;background:rgba(21,19,24,.5);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 0 0 1px #ffffff14}
.tv-chip{all:unset;cursor:pointer;box-sizing:border-box;min-height:2.75rem;min-width:7rem;padding:0.25rem 0.875rem;display:inline-flex;align-items:center;border-radius:0.625rem;background:transparent;white-space:nowrap;color:#f5efe4;font-size:0.875rem}
.tv-chip.on{color:var(--g);box-shadow:inset 0 0 0 1.5px var(--g)}
.tv-chip:focus-visible{outline:2px solid var(--g)}
.tv-btn{all:unset;cursor:pointer;box-sizing:border-box;min-height:2.75rem;width:2.75rem;padding:0;display:inline-flex;align-items:center;justify-content:center;
  border-radius:0.875rem;background:var(--c);color:#f5efe4;font-size:0.875rem}
.tv-btn.on{color:var(--g);box-shadow:inset 0 0 0 1.5px var(--g)}
.tv-btn:focus-visible{outline:2px solid var(--g);outline-offset:2px}
.tv-bar p{flex:1 1 100%;margin:0;text-align:center;font-size:0.8125rem;color:var(--mu)}
@media (max-width:40rem){.tv-tip strong{font-size:1rem}.tv-tip em{font-size:0.6875rem}}
`;
