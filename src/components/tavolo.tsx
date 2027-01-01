import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOWLS, bowlFrequency, damp, setAmbient, setPitchScale, setWater, startWater, strike, unlock, type BowlId } from "@/lib/bowls";
import { pointerStrikeLevel } from "@/lib/strike-level";
import { useTopThumbs } from "@/components/stage-3d";

const PREFS_KEY = "campane-prefs";
const SCALES: Record<string, number> = { profondo: 0.42, grave: 0.5, telefono: 0.7, "432": 1, note: 0 };
/** Due file: dalla più grave alla più acuta, come sul tavolo di chi suona. */
const ROWS: BowlId[][] = [
  ["ultabati", "jambati", "lingam", "naga"],
  ["thadobati", "manipuri", "mani"],
];
const MIN_GAP_MS = 220;

/** Ritmo 0 = molto lento, 100 = veloce: da un colpo ogni ~9 s a uno ogni ~0,35 s. */
const intervalFor = (rhythm: number) => 9000 * Math.pow(0.35 / 9, rhythm / 100);

export function Tavolo() {
  const thumbs = useTopThumbs();
  const [rhythm, setRhythm] = useState(35);
  const [repeat, setRepeat] = useState(false);
  const [lit, setLit] = useState<Record<string, number>>({});
  const [scale, setScale] = useState(0.5);
  const [filled, setFilled] = useState(false);
  const [stream, setStream] = useState(false);
  const last = useRef(new Map<BowlId, number>());
  const pattern = useRef<BowlId[]>([]);
  const dragging = useRef(false);
  const lastHit = useRef<BowlId | null>(null);
  const rhythmRef = useRef(rhythm);
  rhythmRef.current = rhythm;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const tono = raw ? (JSON.parse(raw) as { tono?: string }).tono : undefined;
      if (tono && tono in SCALES) setScale(SCALES[tono]!);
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

  const idAt = (x: number, y: number) => {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-bowl]");
    return (element?.dataset.bowl as BowlId | undefined) ?? null;
  };

  const down = (event: React.PointerEvent<HTMLElement>, id: BowlId) => {
    dragging.current = true;
    lastHit.current = id;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    const angle = Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2);
    play(id, pointerStrikeLevel(event.nativeEvent, event.currentTarget), angle);
  };
  const move = (event: React.PointerEvent<HTMLElement>) => {
    if (!dragging.current) return;
    const id = idAt(event.clientX, event.clientY);
    if (!id || id === lastHit.current) return;
    lastHit.current = id;
    play(id, 0.4 + Math.random() * 0.25, Math.random() * Math.PI * 2);
  };
  const up = () => {
    dragging.current = false;
    lastHit.current = null;
  };

  const hzLabel = (id: BowlId) => {
    const bowl = BOWLS.find((item) => item.id === id)!;
    return Math.round(bowlFrequency(bowl, scale));
  };

  return (
    <main
      className="tavolo"
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ touchAction: "none" }}
    >
      <style>{CSS}</style>
      <header className="tv-head">
        <Link to="/" className="tv-back" aria-label="Torna alle campane">
          ← Campane
        </Link>
        <h1>Tutte le campane</h1>
      </header>
      <section className="tv-table" aria-label="Le sette campane viste dall'alto">
        {ROWS.map((row, r) => (
          <div className="tv-row" key={r}>
            {row.map((id) => {
              const index = BOWLS.findIndex((item) => item.id === id);
              const bowl = BOWLS[index]!;
              return (
                <button
                  key={id}
                  type="button"
                  data-bowl={id}
                  className="tv-bowl"
                  aria-label={`${bowl.name}, ${hzLabel(id)} Hz`}
                  onPointerDown={(event) => down(event, id)}
                  onContextMenu={(event) => event.preventDefault()}
                >
                  <span className="tv-plate">
                    {filled ? (
                      <span className="tv-water">
                        <span key={"s" + (lit[id] ?? 0)} className={lit[id] ? "tv-shake on" : "tv-shake"}>
                          <span className="tv-ripple on" />
                          <span className="tv-ripple on r2" />
                          <span className="tv-ripple on r3" />
                        </span>
                      </span>
                    ) : null}
                    <span key={lit[id] ?? 0} className={lit[id] ? "tv-ring on" : "tv-ring"} />
                    {thumbs[index] ? <img src={thumbs[index]} alt="" draggable={false} /> : <span className="tv-wait" />}
                  </span>
                  <span className="tv-name">{bowl.name}</span>
                  <span className="tv-hz">{hzLabel(id)} Hz</span>
                </button>
              );
            })}
          </div>
        ))}
      </section>
      <footer className="tv-bar">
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
        <button type="button" className={repeat ? "tv-btn on" : "tv-btn"} aria-pressed={repeat} onClick={() => setRepeat((v) => !v)}>
          {repeat ? "Ferma" : "Ripeti"}
        </button>
        <button type="button" className={filled ? "tv-btn on" : "tv-btn"} aria-pressed={filled} onClick={() => setFilled((v) => !v)}>
          {filled ? "Svuota" : "Riempi"}
        </button>
        <button type="button" className={stream ? "tv-btn on" : "tv-btn"} aria-pressed={stream} onClick={toggleStream}>
          Acqua
        </button>
        <button type="button" className="tv-btn" onClick={() => BOWLS.forEach((item) => damp(item.id))}>
          Silenzio
        </button>
        <p>Tocca per suonare · scorri il dito sulle campane per un arpeggio · tasti 1–7.</p>
      </footer>
    </main>
  );
}

const CSS = `
.tavolo{--inchiostro:#0c100e;--pietra:#1c2420;--pergamena:#f4ecdf;--nebbia:#b4aa9c;--bronzo:#d4a77d;--bronzo-scuro:#8a6240;min-height:100dvh;display:flex;flex-direction:column;color:var(--pergamena);font-family:Outfit,system-ui,sans-serif;
  background:#000;user-select:none;-webkit-user-select:none}
.tv-head{display:flex;align-items:center;gap:14px;padding:14px 18px}
.tv-head h1{font:500 1.5rem "Cormorant Garamond",serif;margin:0;letter-spacing:.02em}
.tv-back{color:var(--bronzo);text-decoration:none;font-size:.95rem;padding:8px 4px}
.tv-table{flex:1;display:flex;flex-direction:column;justify-content:center;gap:clamp(6px,2.5vh,26px);padding:0 10px}
.tv-row{display:flex;justify-content:center;align-items:flex-start;gap:clamp(0px,1.5vw,18px)}
.tv-bowl{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;
  width:min(23.5vw,calc((100dvh - 250px) / 2 - 46px),340px);-webkit-tap-highlight-color:transparent;touch-action:none}
.tv-bowl:focus-visible .tv-plate{outline:2px solid var(--bronzo);outline-offset:3px}
.tv-plate{position:relative;display:block;width:100%;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle,rgba(138,98,64,.32) 0%,rgba(138,98,64,.16) 62%,transparent 63%);}
.tv-plate img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;
  filter:drop-shadow(0 10px 14px rgba(0,0,0,.55));transition:transform .12s}
.tv-bowl:active .tv-plate img{transform:scale(.975)}
.tv-water{z-index:1;position:absolute;inset:12.5%;border-radius:50%;overflow:hidden;pointer-events:none;
  background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.13),rgba(255,255,255,.03) 60%,rgba(0,0,0,.08));
  box-shadow:inset 0 0 12px rgba(255,255,255,.16)}
.tv-water::before{content:"";position:absolute;inset:-30%;border-radius:50%;
  background:conic-gradient(from 0deg,transparent 0 18%,rgba(255,255,255,.2) 24%,transparent 32% 58%,rgba(255,255,255,.14) 66%,transparent 74%);
  animation:tvdrift 9s linear infinite}
@keyframes tvdrift{to{transform:rotate(360deg)}}
.tv-shake{position:absolute;inset:0;border-radius:50%}
.tv-shake.on{animation:tvshake 1.6s ease-out}
@keyframes tvshake{0%{transform:scale(1.0)}12%{transform:scale(.93)}30%{transform:scale(1.04)}55%{transform:scale(.99)}100%{transform:scale(1)}}
.tv-ripple{position:absolute;inset:0;border-radius:50%;border:3px solid rgba(255,255,255,0);opacity:0}
.tv-ripple.on{animation:tvripple 2.6s ease-out forwards}
.tv-ripple.r2.on{animation-delay:.35s}
.tv-ripple.r3.on{animation-delay:.7s}
@keyframes tvripple{0%{opacity:1;transform:scale(.06);border-color:rgba(255,255,255,.8)}100%{opacity:0;transform:scale(1.05);border-color:rgba(255,255,255,0)}}
@media (prefers-reduced-motion:reduce){.tv-shake.on,.tv-water::before{animation:none}.tv-ripple.on{animation-duration:1.4s}.tv-ripple.r2.on,.tv-ripple.r3.on{animation:none;opacity:0}}
.tv-wait{position:absolute;inset:18%;border-radius:50%;background:rgba(255,255,255,.06)}
.tv-ring{z-index:2;position:absolute;inset:6%;border-radius:50%;border:2px solid rgba(212,167,125,0);pointer-events:none}
.tv-ring.on{animation:tvring 1.6s ease-out forwards}
@keyframes tvring{0%{transform:scale(.82);border-color:rgba(212,167,125,.9);box-shadow:0 0 22px rgba(212,167,125,.5)}100%{transform:scale(1.22);border-color:rgba(212,167,125,0);box-shadow:0 0 0 rgba(212,167,125,0)}}
@media (prefers-reduced-motion:reduce){.tv-ring.on{animation:none}.tv-bowl:active .tv-plate img{transform:none}}
.tv-name{font:500 1rem "Cormorant Garamond",serif;color:var(--pergamena)}
.tv-hz{font-size:.78rem;color:var(--nebbia)}
.tv-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 18px;padding:12px 18px calc(16px + env(safe-area-inset-bottom));
  background:#000;border-top:1px solid #ffffff10;touch-action:auto}
.tv-rhythm{display:flex;align-items:center;gap:10px;flex:1 1 100%;max-width:520px}
.tv-rhythm input{flex:1;accent-color:var(--bronzo);height:32px}
.tv-rhythm em{font-style:normal;color:var(--nebbia);min-width:3.4em;text-align:right;font-size:.85rem}
.tv-btn{all:unset;cursor:pointer;min-height:44px;min-width:76px;box-sizing:border-box;text-align:center;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;
  border:1px solid var(--bronzo-scuro);border-radius:22px;color:var(--bronzo);font-size:.95rem}
.tv-btn.on{background:var(--bronzo);color:var(--inchiostro)}
.tv-btn:focus-visible{outline:2px solid var(--pergamena);outline-offset:2px}
.tv-bar p{flex:1 1 100%;margin:0;text-align:center;font-size:.8rem;color:var(--nebbia)}
@media (max-width:640px){.tv-bowl{width:min(23.5vw,calc((100dvh - 290px) / 2 - 40px))}.tv-name{font-size:.85rem}.tv-hz{font-size:.7rem}}
`;
