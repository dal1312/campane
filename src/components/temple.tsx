import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Stage3D, useBowlThumbs, useGroupArt, type StrikePart } from "@/components/stage-3d";
import "@/night.css";
import { asset } from "@/lib/asset";
import { useMediaSession, useWakeLock } from "@/lib/keep-awake";
import { runProgram } from "@/lib/program-scheduler";
import {
  BOWL_BY_ID,
  bowlFrequency,
  BOWLS,
  fadeOut,
  setMaster,
  setMalletKind,
  setDrone,
  type DroneKind,
  type MalletKind,
  setPitchScale,
  setSustain,
  AMBIENTS,
  setAmbient,
  setWater,
  type AmbientKind,
  silence,
  startWater,
  STRIKE_SECONDS,
  strike,
  damp,
  startRub,
  updateRub,
  stopRub,
  unlock,
  type BowlId,
} from "@/lib/bowls";
import { makeComposition, makeEndless, type PathId } from "@/lib/compositions";
import { SONGS, isSong, makeSong } from "@/lib/songs";

const PREFS_KEY = "campane-prefs";
const DURATIONS = [
  { id: "libero", label: "Libero", minutes: 0 },
  { id: "continuo", label: "Continuo", minutes: 0 },
  { id: "5", label: "5 min", minutes: 5 },
  { id: "10", label: "10 min", minutes: 10 },
  { id: "20", label: "20 min", minutes: 20 },
  { id: "40", label: "40 min", minutes: 40 },
  { id: "60", label: "1 ora", minutes: 60 },
] as const;
type DurationId = (typeof DURATIONS)[number]["id"];
const KEY_MAP = ["A", "S", "D", "F", "J", "K", "L"];
const PATHS: { id: PathId; title: string; detail: string }[] = [
  { id: "riposo", title: "Riposo", detail: "Intervalli ampi · campane basse" },
  { id: "respiro", title: "Respiro", detail: "Un battito lento, poi spazio" },
  { id: "concentrazione", title: "Concentrazione", detail: "Un filo più presente e regolare" },
  { id: "tappeto", title: "Tappeto", detail: "Campane sempre accese · onde lente di volume" },
  { id: "parametrica", title: "Componi", detail: "Una sequenza locale, ripetibile" },
];
const DEFAULT_BOWLS: BowlId[] = BOWLS.map((b) => b.id);
function mainBowls(events: { id: BowlId }[]): BowlId[] {
  const count = new Map<BowlId, number>();
  for (const event of events) count.set(event.id, (count.get(event.id) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
}
function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
}
const CARD_IDS: PathId[] = [...PATHS, ...SONGS].map((item) => item.id);
const CARD_BOWLS = CARD_IDS.map((id) =>
  mainBowls(
    isSong(id) ? makeSong(id).events : makeComposition({ path: id, minutes: 10, density: 0.5, interval: 9000, bowls: DEFAULT_BOWLS }),
  ),
);
export function Temple() {
  const [tab, setTab] = useState<"campane" | "percorsi" | "brani" | "impostazioni">("campane");
  const thumbs = useBowlThumbs();
  const [strikeRequest, setStrikeRequest] = useState(0);
  const [filled, setFilled] = useState(false);
  const [droneKind, setDroneKind] = useState<DroneKind>("nessuno");
  const [sleep, setSleep] = useState(false);
  const [dimmed, setDimmed] = useState(false);
  const [mallet, setMallet] = useState<MalletKind>("feltro");
  useEffect(() => {
    setMalletKind(mallet);
  }, [mallet]);
  const [hitsToday, setHitsToday] = useState(0);
  const [view, setView] = useState<"campana" | "pad">("pad");
  const [pitch, setPitch] = useState<"profondo" | "grave" | "telefono" | "432" | "note">("grave");
  const pitchScale = pitch === "profondo" ? 0.42 : pitch === "grave" ? 0.5 : pitch === "telefono" ? 0.7 : pitch === "note" ? 0 : 1;
  const shownHz = (item: (typeof BOWLS)[number]) => Math.round(bowlFrequency(item, pitchScale));
  useEffect(() => {
    setPitchScale(pitchScale);
  }, [pitchScale]);
  const [selected, setSelected] = useState<BowlId>("thadobati");
  const [held, setHeld] = useState<BowlId[]>([]);
  const [sounding, setSounding] = useState<BowlId[]>([]);
  const [hits, setHits] = useState(0);
  const strikeAngle = useRef(0.5);
  const spotQueue = useRef<number[]>([]);
  function chooseDrone(kind: DroneKind) {
    setDroneKind(kind);
    void unlock();
    try {
      setDrone(kind);
    } catch {
      /* Uscita audio non disponibile. */
    }
    if (kind !== "nessuno") startTimer();
  }
  function chooseAmbient(kind: AmbientKind) {
    setAmbientState(kind);
    void unlock();
    try {
      setAmbient(kind);
      startWater();
    } catch {
      /* Uscita audio non disponibile. */
    }
  }
  const [keyboardDown, setKeyboardDown] = useState<BowlId[]>([]);
  const [, setLastPlayed] = useState<BowlId | null>(null);
  const [volume, setVolume] = useState(72);
  const [duration, setDuration] = useState<DurationId>("libero");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [done, setDone] = useState(false);
  const [waterLevel, setWaterLevel] = useState(42);
  const [ambient, setAmbientState] = useState<AmbientKind>("acqua");
  const [path, setPath] = useState<PathId>("riposo");
  const [density, setDensity] = useState(50);
  const [interval, setInterval] = useState(9000);
  const [usedBowls, setUsedBowls] = useState<BowlId[]>(DEFAULT_BOWLS);
  const [programStarted, setProgramStarted] = useState(false);
  const pressedKeys = useRef(new Set<string>());
  const stopProgramRef = useRef<(() => void) | null>(null);
  const soundTimers = useRef(new Map<BowlId, number>());
  const programEvents = useRef<ReturnType<typeof makeComposition>>([]);
  const programTotalMs = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const prefs = JSON.parse(raw) as {
        volume?: unknown;
        duration?: unknown;
        waterLevel?: unknown;
        ambient?: unknown;
        density?: unknown;
        interval?: unknown;
        path?: unknown;
        bowls?: unknown;
        vista?: unknown;
        tono?: unknown;
        battente?: unknown;
      };
      if (prefs.tono === "profondo" || prefs.tono === "grave" || prefs.tono === "telefono" || prefs.tono === "432" || prefs.tono === "note") setPitch(prefs.tono);
      if (prefs.battente === "legno" || prefs.battente === "feltro" || prefs.battente === "morbido") setMallet(prefs.battente);
      // "view" della vecchia interfaccia non nascondeva il battente: si ignora.
      if (prefs.vista === "campana" || prefs.vista === "pad") setView(prefs.vista);
      if (typeof prefs.volume === "number" && Number.isFinite(prefs.volume))
        setVolume(Math.max(0, Math.min(100, prefs.volume)));
      if (typeof prefs.waterLevel === "number" && Number.isFinite(prefs.waterLevel))
        setWaterLevel(Math.max(0, Math.min(100, prefs.waterLevel)));
      if (AMBIENTS.some((item) => item.id === prefs.ambient)) {
        setAmbientState(prefs.ambient as AmbientKind);
        setAmbient(prefs.ambient as AmbientKind);
      }
      if (typeof prefs.density === "number" && Number.isFinite(prefs.density))
        setDensity(Math.max(10, Math.min(90, prefs.density)));
      if (typeof prefs.interval === "number" && Number.isFinite(prefs.interval))
        setInterval(Math.max(4000, Math.min(18000, prefs.interval)));
      if (DURATIONS.some((item) => item.id === prefs.duration))
        setDuration(prefs.duration as DurationId);
      if (PATHS.some((item) => item.id === prefs.path) || SONGS.some((item) => item.id === prefs.path)) setPath(prefs.path as PathId);
      if (Array.isArray(prefs.bowls)) {
        const stored = prefs.bowls.filter((id): id is BowlId =>
          BOWLS.some((item) => item.id === id),
        );
        if (stored.length) setUsedBowls([...new Set(stored)]);
      }
    } catch {
      /* Storage assente, non disponibile o non valido: si usano i valori iniziali. */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ volume, duration, waterLevel, ambient, density, interval, path, bowls: usedBowls, vista: view, tono: pitch, battente: mallet }),
      );
    } catch {
      /* Preferenze facoltative: l'audio continua anche se lo storage non è scrivibile. */
    }
  }, [volume, duration, waterLevel, ambient, density, interval, path, usedBowls, view, pitch, mallet]);
  useEffect(() => {
    setMaster(volume / 100);
  }, [volume]);
  useEffect(() => {
    setWater(waterLevel / 100);
  }, [waterLevel]);
  useEffect(() => {
    // il cronometro scatta solo durante una sessione in corso: a riposo la schermata non si ridisegna
    if (!endsAt || pausedAt) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [endsAt, pausedAt]);
  useEffect(() => {
    if (endsAt && !pausedAt && now >= endsAt) finish();
    // `finish` is stable for this component lifecycle; time is polled every 250 ms.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, endsAt, pausedAt]);
  useEffect(
    () => () => {
      stopProgramRef.current?.();
      soundTimers.current.forEach(window.clearTimeout);
    },
    [],
  );

  function markSounding(id: BowlId) {
    setHits((count) => count + 1);
    setSounding((current) => (current.includes(id) ? current : [...current, id]));
    const oldTimer = soundTimers.current.get(id);
    if (oldTimer) window.clearTimeout(oldTimer);
    soundTimers.current.set(
      id,
      window.setTimeout(() => {
        setSounding((current) => current.filter((item) => item !== id));
        soundTimers.current.delete(id);
      }, STRIKE_SECONDS * 1000),
    );
  }
  useEffect(() => {
    const key = document.querySelector<HTMLElement>(".n-thumb.is-on");
    const row = key?.parentElement;
    if (!key || !row) return;
    row.scrollTo({ left: key.offsetLeft - (row.clientWidth - key.offsetWidth) / 2, behavior: "smooth" });
  }, [selected, tab]);
  useEffect(() => {
    try {
      setHitsToday(Number(localStorage.getItem(`campane-colpi-${new Date().toLocaleDateString("sv")}`) ?? 0));
    } catch {
      /* archivio non disponibile */
    }
  }, []);
  function startTimer() {
    if (startedAt !== null) return;
    const start = Date.now();
    setStartedAt(start);
    const minutes = DURATIONS.find((item) => item.id === duration)?.minutes ?? 0;
    if (minutes) setEndsAt(start + minutes * 60_000);
  }
  function buildProgram(endlessMode: boolean, minutes: number, id: PathId = path) {
    const base = { path: id, density: density / 100, interval, bowls: usedBowls };
    if (endlessMode) return { events: makeEndless(base), totalMs: Infinity };
    if (isSong(id)) {
      const song = makeSong(id);
      return { events: song.events, totalMs: song.durationMs };
    }
    const length = minutes || 10;
    return { events: makeComposition({ ...base, minutes: length }), totalMs: length * 60_000 };
  }
  function setDurationAndDeadline(next: DurationId) {
    setDuration(next);
    if (startedAt === null || done) return;
    const minutes = DURATIONS.find((item) => item.id === next)?.minutes ?? 0;
    const nextEndless = next === "continuo";
    if (!programStarted) {
      setEndsAt(minutes ? startedAt + minutes * 60_000 : null);
      return;
    }
    if (isSong(path) && !nextEndless && !endless) return;
    const program = buildProgram(nextEndless, minutes);
    programEvents.current = program.events;
    programTotalMs.current = program.totalMs;
    setEndsAt(!nextEndless && !isSong(path) && !minutes ? null : Number.isFinite(program.totalMs) ? startedAt + program.totalMs : null);
    if (pausedAt === null) queueProgram(Date.now() - startedAt, program.totalMs / 60_000);
  }
  function countHit() {
    const key = `campane-colpi-${new Date().toLocaleDateString("sv")}`;
    let total = hitsToday + 1;
    try {
      total = Number(localStorage.getItem(key) ?? 0) + 1;
      localStorage.setItem(key, String(total));
    } catch {
      /* archivio non disponibile */
    }
    setHitsToday(total);
  }
  function play(id: BowlId, level = 1, part: StrikePart = "pancia") {
    void unlock();
    countHit();
    setSelected(id);
    setLastPlayed(id);
    setDone(false);
    startTimer();
    try {
      strike(id, level, 0, strikeAngle.current, part);
    } catch {
      /* Browser senza uscita audio. */
    }
    markSounding(id);
  }
  function toggleHold() {
    const enable = !held.includes(selected);
    setHeld((current) =>
      enable ? [...current, selected] : current.filter((id) => id !== selected),
    );
    void unlock();
    try {
      if (enable) startWater();
      setSustain(selected, enable);
    } catch {
      /* Uscita audio non disponibile. */
    }
    if (enable) {
      startTimer();
      setDone(false);
      setLastPlayed(selected);
      markSounding(selected);
    } else {
      const oldTimer = soundTimers.current.get(selected);
      if (oldTimer) window.clearTimeout(oldTimer);
      soundTimers.current.set(
        selected,
        window.setTimeout(() => {
          setSounding((current) => current.filter((id) => id !== selected));
          soundTimers.current.delete(selected);
        }, 2800),
      );
    }
  }
  function clearSchedule() {
    stopProgramRef.current?.();
    stopProgramRef.current = null;
  }
  function queueProgram(elapsed: number, minutes: number) {
    clearSchedule();
    stopProgramRef.current = runProgram(programEvents.current, elapsed, minutes * 60_000, {
      play: (event, delaySec) => {
        const spot = Math.random() * Math.PI * 2;
        spotQueue.current.push(spot);
        try {
          strike(event.id, event.level, delaySec, spot);
        } catch {
          /* Uscita audio non disponibile. */
        }
      },
      show: (event) => {
        const next = spotQueue.current.shift();
        if (next !== undefined) strikeAngle.current = next;
        setSelected(event.id);
        setLastPlayed(event.id);
        markSounding(event.id);
      },
      finish,
    });
  }
  function logSession() {
    setDimmed(false);
  }
  function hush() {
    logSession();
    setDroneKind("nessuno");
    clearSchedule();
    silence();
    setHeld([]);
    setSounding([]);
    setLastPlayed(null);
    setProgramStarted(false);
    setPausedAt(null);
    setStartedAt(null);
    setEndsAt(null);
    setDone(false);
  }
  function finish() {
    logSession();
    setDroneKind("nessuno");
    clearSchedule();
    fadeOut(8);
    setHeld([]);
    setProgramStarted(false);
    setPausedAt(null);
    setEndsAt(null);
    setStartedAt(null);
    setDone(true);
    setSounding([]);
  }
  const endless = duration === "continuo";
  const selectedMinutes = DURATIONS.find((item) => item.id === duration)?.minutes ?? 0;
  function startPath(id: PathId) {
    const keptDrone = droneKind;
    hush();
    chooseDrone(keptDrone);
    setPath(id);
    void unlock();
    setDone(false);
    setProgramStarted(true);
    const start = Date.now();
    setStartedAt(start);
    setPausedAt(null);
    if (selectedMinutes) setEndsAt(start + selectedMinutes * 60_000);
    try {
      startWater();
    } catch {
      /* Percorso disponibile anche senza ambiente Web Audio. */
    }
    const program = buildProgram(endless, selectedMinutes, id);
    if (Number.isFinite(program.totalMs)) setEndsAt(start + program.totalMs);
    else setEndsAt(null);
    if (!endless && !isSong(id) && !selectedMinutes) {
      setDuration("10");
    }
    programEvents.current = program.events;
    programTotalMs.current = program.totalMs;
    queueProgram(0, program.totalMs / 60_000);
  }
  function togglePause() {
    if (pausedAt !== null) {
      const shift = Date.now() - pausedAt;
      if (startedAt !== null) setStartedAt(startedAt + shift);
      if (endsAt !== null) setEndsAt(endsAt + shift);
      setPausedAt(null);
      try {
        unlock();
        startWater();
      } catch {
        /* no-op */
      }
      if (programStarted && startedAt !== null)
        queueProgram(Date.now() - (startedAt + shift), programTotalMs.current / 60_000);
    } else {
      setPausedAt(Date.now());
      clearSchedule();
      try {
        silence();
      } catch {
        /* no-op */
      }
      setHeld([]);
      setSounding([]);
    }
  }

  const sessionRunning = startedAt !== null;
  const sessionPaused = pausedAt !== null;
  useWakeLock(sessionRunning && !sessionPaused);
  // modalità sonno: dopo 20 secondi senza tocchi lo schermo si scurisce
  useEffect(() => {
    if (!sleep || !sessionRunning || dimmed) return;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setDimmed(true), 20_000);
    };
    arm();
    window.addEventListener("pointerdown", arm);
    window.addEventListener("keydown", arm);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
  }, [sleep, sessionRunning, dimmed]);
  useMediaSession({ active: sessionRunning, paused: sessionPaused, onToggle: togglePause });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        tab !== "campane" ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      )
        return;
      const index = KEY_MAP.indexOf(event.key.toUpperCase());
      if (index < 0 || pressedKeys.current.has(event.key.toUpperCase())) return;
      pressedKeys.current.add(event.key.toUpperCase());
      setKeyboardDown((current) =>
        current.includes(BOWLS[index]!.id) ? current : [...current, BOWLS[index]!.id],
      );
      event.preventDefault();
      play(BOWLS[index]!.id, event.shiftKey ? 0.35 : 1);
    }
    function onKeyUp(event: KeyboardEvent) {
      const key = event.key.toUpperCase();
      pressedKeys.current.delete(key);
      const index = KEY_MAP.indexOf(key);
      if (index >= 0) setKeyboardDown((current) => current.filter((id) => id !== BOWLS[index]!.id));
    }
    function clearPressed() {
      pressedKeys.current.clear();
      setKeyboardDown([]);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearPressed);
    document.addEventListener("visibilitychange", clearPressed);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearPressed);
      document.removeEventListener("visibilitychange", clearPressed);
    };
    // `play` intentionally reads latest selection-independent state through React callbacks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, startedAt, duration, done, hitsToday]);

  const bowl = BOWL_BY_ID[selected];
  const remaining = endsAt ? endsAt - now : null;
  const holding = held.includes(selected);
  const progress =
    endsAt && startedAt
      ? Math.min(100, Math.max(0, (((pausedAt ?? now) - startedAt) / (endsAt - startedAt)) * 100))
      : 0;
  const composition = useMemo(
    () =>
      makeComposition({
        path,
        minutes: selectedMinutes || 10,
        density: density / 100,
        interval,
        bowls: usedBowls,
      }),
    [path, selectedMinutes, density, interval, usedBowls],
  );

  const cardArt = useGroupArt(CARD_BOWLS);
  const [menu, setMenu] = useState<string | null>(null);
  const chips = (label: string, value: string, options: readonly { id: string; label: string }[], onChange: (id: string) => void) => {
    const open = menu === label;
    const current = options.find((item) => item.id === value)?.label ?? "";
    return (
      <section className="n-sel" onKeyDown={(event) => event.key === "Escape" && setMenu(null)}>
        <h2>{label}</h2>
        <div className="n-drop">
          <button type="button" className="n-dropbtn" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${current}`} onClick={() => setMenu(open ? null : label)}>
            {current}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {open ? (
            <>
              <button type="button" className="n-scrim" aria-label="Chiudi il menu" tabIndex={-1} onClick={() => setMenu(null)} />
              <div className="n-menu" role="listbox" aria-label={label}>
                {options.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={value === item.id}
                    className={value === item.id ? "is-on" : ""}
                    onClick={() => {
                      onChange(item.id);
                      setMenu(null);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </section>
    );
  };
  const playing = programStarted && pausedAt === null;
  const playingTitle = [...PATHS, ...SONGS].find((item) => item.id === path)?.title ?? "";
  const card = (id: PathId, name: string, detail: string) => {
    const current = programStarted && path === id;
    const active = current && playing;
    const image = cardArt[CARD_IDS.indexOf(id)];
    return (
      <div key={id} className={`n-card${path === id ? " is-on" : ""}${active ? " is-playing" : ""}`}>
        <button type="button" className="n-card-body" aria-pressed={path === id} disabled={programStarted} onClick={() => setPath(id)}>
          <span className="n-art">{image && <img src={image} alt="" draggable={false} />}</span>
          <span className="n-card-text">
            <b>{name}</b>
            <small>{detail}</small>
          </span>
        </button>
        <button
          type="button"
          className="n-go"
          aria-label={`${active ? "Pausa" : current ? "Riprendi" : "Avvia"} ${name}`}
          style={{ "--p": `${current ? progress : 0}%` } as CSSProperties}
          onClick={() => (current ? togglePause() : startPath(id))}
        >
          <span>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={active ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5l11 7-11 7z"} />
            </svg>
          </span>
        </button>
      </div>
    );
  };
  const time = remaining !== null ? formatRemaining(pausedAt ? endsAt! - pausedAt : remaining) : null;

  return (
    <main className="n-app">
      <div className="n-screen">
        {tab === "campane" && (
          <div className="n-play">
            <h1>{bowl.name}</h1>
            <p>{shownHz(bowl)} Hz</p>
            {(done || programStarted || time) && (
              <p aria-live="polite">
                {done
                  ? "Il silenzio, con una dissolvenza di otto secondi."
                  : programStarted
                    ? `In ascolto${endless ? " · continuo" : ""}${time ? ` · ${pausedAt ? "in pausa " : ""}${time}` : ""}`
                    : `Residuo ${time}`}
              </p>
            )}
            <div className="n-stage">
              <Stage3D
                bowl={selected}
                hits={hits}
                mallet={view === "pad"}
                malletKind={mallet}
                request={strikeRequest}
                water={filled}
                angleRef={strikeAngle}
                onStrike={(level, part) => play(selected, level, part)}
                onRubStart={() => {
                  void unlock();
                  startRub(selected);
                }}
                onRub={updateRub}
                onRubEnd={() => stopRub()}
                onDamp={() => damp(selected)}
              />
            </div>
            {endsAt !== null && (
              <div className="n-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            )}
            <div className="n-shelf" role="group" aria-label="Scegli una campana">
              {BOWLS.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={`n-thumb${selected === item.id ? " is-on" : ""}${sounding.includes(item.id) || keyboardDown.includes(item.id) ? " is-ringing" : ""}`}
                  aria-pressed={selected === item.id}
                  aria-keyshortcuts={KEY_MAP[index]}
                  aria-label={`${item.name}, ${shownHz(item)} hertz`}
                  onClick={() => {
                    setSelected(item.id);
                    void unlock();
                    setStrikeRequest((n) => n + 1);
                  }}
                >
                  <img src={thumbs[index] ?? asset(`/bowls/${item.id}.png`)} alt="" draggable={false} />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
            <div className="n-actions">
              {programStarted ? (
                <button type="button" onClick={togglePause}>{pausedAt ? "Riprendi" : "Pausa"}</button>
              ) : (
                <button type="button" aria-pressed={holding} className={holding ? "is-on" : ""} onClick={toggleHold}>{holding ? "Rilascia" : "Tieni"}</button>
              )}
              <button type="button" onClick={hush}>Silenzio</button>
              <button type="button" aria-pressed={filled} className={filled ? "is-on" : ""} onClick={() => setFilled((on) => !on)}>
                {filled ? "Svuota" : "Riempi"}
              </button>
              <div className="n-drop n-up" onKeyDown={(event) => event.key === "Escape" && setMenu(null)}>
                {(() => {
                  const open = menu === "ambiente-rapido";
                  const label = AMBIENTS.find((item) => item.id === ambient)?.label ?? "Ambiente";
                  return (
                    <>
                      <button type="button" className={ambient !== "nessuno" ? "is-on" : ""} aria-haspopup="listbox" aria-expanded={open} aria-label={`Ambiente: ${label}`} onClick={() => setMenu(open ? null : "ambiente-rapido")}>
                        {label}
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m6 15 6-6 6 6" />
                        </svg>
                      </button>
                      {open ? (
                        <>
                          <button type="button" className="n-scrim" aria-label="Chiudi il menu" tabIndex={-1} onClick={() => setMenu(null)} />
                          <div className="n-menu" role="listbox" aria-label="Ambiente">
                            {AMBIENTS.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                role="option"
                                aria-selected={ambient === item.id}
                                className={ambient === item.id ? "is-on" : ""}
                                onClick={() => {
                                  chooseAmbient(item.id);
                                  setMenu(null);
                                }}
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </>
                      ) : null}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {(tab === "percorsi" || tab === "brani") && (
          <div className="n-box">
            <h1>{tab === "percorsi" ? "Percorsi" : "Brani"}</h1>
            <p>{tab === "percorsi" ? "Sequenze che si compongono mentre ascolti" : "Brani pronti"}</p>
            {tab === "percorsi"
              ? PATHS.map((item) => card(item.id, item.title, item.detail))
              : SONGS.map((item) => card(item.id, item.title, `${item.detail} · ${Math.round(makeSong(item.id).durationMs / 60_000)} min`))}
            {tab === "percorsi" && path === "parametrica" && (
              <section className="n-compose">
                <label>
                  Densità {density}%
                  <input type="range" min="10" max="90" step="5" value={density} onChange={(e) => setDensity(Number(e.target.value))} />
                </label>
                <label>
                  Intervallo {(interval / 1000).toFixed(1)} s
                  <input type="range" min="4000" max="18000" step="1000" value={interval} onChange={(e) => setInterval(Number(e.target.value))} />
                </label>
                <label>
                  Livello ambiente {waterLevel}%
                  <input type="range" min="0" max="100" value={waterLevel} onChange={(e) => setWaterLevel(Number(e.target.value))} />
                </label>
                <div className="n-chips">
                  {BOWLS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={usedBowls.includes(item.id)}
                      className={usedBowls.includes(item.id) ? "is-on" : ""}
                      onClick={() =>
                        setUsedBowls((old) =>
                          !old.includes(item.id) ? [...old, item.id] : old.length > 1 ? old.filter((id) => id !== item.id) : old,
                        )
                      }
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
                <p>{composition.length} suoni: stessi parametri, stessa sequenza.</p>
              </section>
            )}
          </div>
        )}

        {tab === "impostazioni" && (
          <div className="n-box">
            <h1>Impostazioni</h1>
            <div className="n-groups">
            <details className="n-grp" open>
              <summary>Suono</summary>
              <div className="n-vol">
                <h2>Volume {volume}%</h2>
                <input type="range" min="0" max="100" value={volume} aria-label="Volume generale" onChange={(e) => setVolume(Number(e.target.value))} />
              </div>
              {chips(
                "Tono",
                pitch,
                [
                  { id: "profondo", label: "Profondo" },
                  { id: "grave", label: "Grave" },
                  { id: "telefono", label: "Telefono" },
                  { id: "432", label: "432 Hz" },
                  { id: "note", label: "Sette note" },
                ],
                (id) => setPitch(id as "profondo" | "grave" | "telefono" | "432" | "note"),
              )}
              {chips(
                "Battente",
                mallet,
                [
                  { id: "legno", label: "Legno" },
                  { id: "feltro", label: "Feltro" },
                  { id: "morbido", label: "Morbido" },
                ],
                (id) => setMallet(id as MalletKind),
              )}
            </details>
            <details className="n-grp" open>
              <summary>Atmosfera</summary>
              {chips("Ambiente", ambient, AMBIENTS, (id) => chooseAmbient(id as AmbientKind))}
              {chips(
                "Suono di fondo",
                droneKind,
                [
                  { id: "nessuno", label: "Nessuno" },
                  { id: "om", label: "Om" },
                  { id: "terra", label: "Terra" },
                  { id: "cristallo", label: "Cristallo" },
                ],
                (id) => chooseDrone(id as DroneKind),
              )}
            </details>
            <details className="n-grp" open>
              <summary>Sessione e vista</summary>
              {chips("Durata", duration, DURATIONS, (id) => setDurationAndDeadline(id as DurationId))}
              {chips(
                "Schermo",
                sleep ? "sonno" : "normale",
                [
                  { id: "normale", label: "Normale" },
                  { id: "sonno", label: "Sonno" },
                ],
                (id) => setSleep(id === "sonno"),
              )}
              {chips(
                "Vista",
                view,
                [
                  { id: "pad", label: "Con battente" },
                  { id: "campana", label: "Solo campana" },
                ],
                (id) => setView(id as "campana" | "pad"),
              )}
            </details>
            </div>
          </div>
        )}
      </div>
      {programStarted && tab !== "campane" && (
        <div className="n-mini" role="group" aria-label="In ascolto">
          <button type="button" className="n-mini-name" onClick={() => setTab("campane")}>
            <b>{playingTitle}</b>
            <small>{pausedAt ? "In pausa" : "In ascolto"}{time ? ` · ${time}` : ""}</small>
          </button>
          <button type="button" aria-label={pausedAt ? "Riprendi" : "Pausa"} onClick={togglePause}>{pausedAt ? "▶" : "❚❚"}</button>
          <button type="button" aria-label="Ferma" onClick={hush}>■</button>
        </div>
      )}
      {dimmed && sessionRunning && (
        <button type="button" className="n-dim" onClick={() => setDimmed(false)}>
          {time ?? "In ascolto"}
          <small>Tocca per riaccendere</small>
        </button>
      )}
      <nav className="n-tabs" aria-label="Sezioni">
        {(["campane", "percorsi", "brani", "impostazioni"] as const).map((id) => (
          <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>
            {id[0]!.toUpperCase() + id.slice(1)}
          </button>
        ))}
        <Link to="/tavolo" className="n-tabs-link">
          Tavolo
        </Link>
      </nav>
    </main>
  );
}
