import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BowlFace } from "@/components/bowl-face";
import { Bowl3D } from "@/components/bowl-3d";
import { BowlPhotoHero } from "@/components/bowl-photo-hero";
import { ChipSelect } from "@/components/chip-select";
import { BowlTop } from "@/components/bowl-top";
import { useMediaSession, useWakeLock } from "@/lib/keep-awake";
import { runProgram } from "@/lib/program-scheduler";
import {
  BOWL_BY_ID,
  BOWLS,
  fadeOut,
  setMaster,
  setPitchScale,
  setSustain,
  AMBIENTS,
  setAmbient,
  setWater,
  type AmbientKind,
  silence,
  startWater,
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
function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
}
export function Temple() {
  const [mode, setMode] = useState<"suona" | "ascolta">("suona");
  const [view, setView] = useState<"campana" | "pad">("pad");
  const [pitch, setPitch] = useState<"profondo" | "grave" | "432">("profondo");
  const pitchScale = pitch === "profondo" ? 0.42 : pitch === "grave" ? 0.5 : 1;
  const shownHz = (hz: number) => Math.round(hz * pitchScale);
  useEffect(() => {
    setPitchScale(pitchScale);
  }, [pitchScale]);
  const [selected, setSelected] = useState<BowlId>("thadobati");
  const [held, setHeld] = useState<BowlId[]>([]);
  const [sounding, setSounding] = useState<BowlId[]>([]);
  const [hits, setHits] = useState(0);
  const strikeAngle = useRef(0.5);
  const rubbingRef = useRef(false);
  const [photoTest, setPhotoTest] = useState(false);
  useEffect(() => {
    setPhotoTest(new URLSearchParams(window.location.search).has("foto"));
  }, []);
  const spotQueue = useRef<number[]>([]);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem("campane-hint")) setHint(true);
    } catch {
      /* archivio non disponibile */
    }
  }, []);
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
  function dismissHint() {
    setHint(false);
    try {
      localStorage.setItem("campane-hint", "1");
    } catch {
      /* archivio non disponibile */
    }
  }
  const [keyboardDown, setKeyboardDown] = useState<BowlId[]>([]);
  const [lastPlayed, setLastPlayed] = useState<BowlId | null>(null);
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
        view?: unknown;
        pitch?: unknown;
      };
      if (prefs.pitch === "profondo" || prefs.pitch === "grave" || prefs.pitch === "432") setPitch(prefs.pitch);
      if (prefs.view === "campana" || prefs.view === "pad") setView(prefs.view);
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
        JSON.stringify({ volume, duration, waterLevel, ambient, density, interval, path, bowls: usedBowls, view, pitch }),
      );
    } catch {
      /* Preferenze facoltative: l'audio continua anche se lo storage non è scrivibile. */
    }
  }, [volume, duration, waterLevel, ambient, density, interval, path, usedBowls, view, pitch]);
  useEffect(() => {
    setMaster(volume / 100);
  }, [volume]);
  useEffect(() => {
    setWater(waterLevel / 100);
  }, [waterLevel]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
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
      }, BOWL_BY_ID[id].modes[0]!.decay * 1000),
    );
  }
  useEffect(() => {
    const key = document.querySelector<HTMLElement>(".bowl-key.is-selected");
    const row = key?.parentElement;
    if (!key || !row) return;
    row.scrollTo({
      left: key.offsetLeft - (row.clientWidth - key.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [selected]);
  function startTimer() {
    if (startedAt !== null) return;
    const start = Date.now();
    setStartedAt(start);
    const minutes = DURATIONS.find((item) => item.id === duration)?.minutes ?? 0;
    if (minutes) setEndsAt(start + minutes * 60_000);
  }
  function buildProgram(endlessMode: boolean, minutes: number) {
    const base = { path, density: density / 100, interval, bowls: usedBowls };
    if (endlessMode) return { events: makeEndless(base), totalMs: Infinity };
    if (isSong(path)) {
      const song = makeSong(path);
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
  function play(id: BowlId, level = 1) {
    void unlock();
    dismissHint();
    setSelected(id);
    setLastPlayed(id);
    setDone(false);
    startTimer();
    try {
      strike(id, level, 0, strikeAngle.current);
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
  function hush() {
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
  function startPath() {
    hush();
    void unlock();
    setDone(false);
    setProgramStarted(true);
    setMode("ascolta");
    const start = Date.now();
    setStartedAt(start);
    setPausedAt(null);
    if (selectedMinutes) setEndsAt(start + selectedMinutes * 60_000);
    try {
      startWater();
    } catch {
      /* Percorso disponibile anche senza ambiente Web Audio. */
    }
    const program = buildProgram(endless, selectedMinutes);
    if (Number.isFinite(program.totalMs)) setEndsAt(start + program.totalMs);
    else setEndsAt(null);
    if (!endless && !isSong(path) && !selectedMinutes) {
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
  useMediaSession({ active: sessionRunning, paused: sessionPaused, onToggle: togglePause });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        mode !== "suona" ||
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
      play(BOWLS[index]!.id);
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
  }, [mode, startedAt, duration, done]);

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

  return (
    <main className="temple mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-5 sm:px-8 sm:py-7">
      <header className="mb-5 flex items-center justify-between">
        <h1 className="eyebrow text-xs font-medium text-mist">
          Campane
        </h1>
      </header>
      <nav className="mode-tabs grid grid-cols-2" aria-label="Modalità">
        <button
          className={mode === "suona" ? "mode-tab is-active" : "mode-tab"}
          aria-pressed={mode === "suona"}
          onClick={() => setMode("suona")}
        >
          Suona
        </button>
        <button
          className={mode === "ascolta" ? "mode-tab is-active" : "mode-tab"}
          aria-pressed={mode === "ascolta"}
          onClick={() => setMode("ascolta")}
        >
          Ascolta
        </button>
      </nav>
      <section className="instrument-panel mt-4 rounded-2xl px-4 py-5 sm:px-6">
        <div
          className={`items-center justify-between gap-3 text-sm text-mist ${mode === "ascolta" || remaining !== null ? "flex min-h-8" : "hidden"}`}
          aria-live="polite"
        >
          <span className="status-label">
            {mode === "suona"
              ? ""
              : programStarted
                ? `In ascolto · ${lastPlayed ? BOWL_BY_ID[lastPlayed].name : "avvio"}${endless ? " · continuo" : ""}`
                : ""}
          </span>
          {remaining !== null && (
            <span className="remaining-label">
              {pausedAt ? "In pausa · " : "Residuo · "}
              {formatRemaining(pausedAt ? endsAt! - pausedAt : remaining)}
            </span>
          )}
        </div>
        {mode === "suona" && (
        <div
          className="instrument-scene"
          aria-label="Campane selezionabili"
        >
          <span
            className={
              sounding.includes(selected) && pausedAt === null
                ? "sound-halo is-ringing"
                : "sound-halo"
            }
          />
          {(
            <div className="bowl-orbit" role="group" aria-label="Seleziona e suona una campana">
              {BOWLS.map((item, index) => {
                const angle = (((index * 360) / BOWLS.length - 90) * Math.PI) / 180;
                const position = {
                  "--orbit-x": `${Math.cos(angle) * 36}%`,
                  "--orbit-y": `${Math.sin(angle) * 36}%`,
                } as CSSProperties;
                const active = selected === item.id;
                const on = held.includes(item.id);
                const ringing = sounding.includes(item.id) && pausedAt === null;
                const isKeyDown = keyboardDown.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    style={position}
                    data-sustain={on}
                    data-ringing={ringing}
                    data-keydown={isKeyDown}
                    aria-pressed={active}
                    aria-keyshortcuts={KEY_MAP[index]}
                    aria-label={`${item.name}, ${shownHz(item.hz)} hertz`}
                    onPointerDown={(event) => {
                      // Suona subito al tocco, così più dita su campane diverse suonano insieme.
                      if (event.pointerType === "mouse" && event.button !== 0) return;
                      play(item.id);
                    }}
                    onClick={(event) => {
                      // I click da mouse e touch sono già stati gestiti dal pointerdown; resta la tastiera.
                      if (event.detail === 0) play(item.id);
                    }}
                    className={`bowl-key ${active ? "is-selected" : ""}`}
                  >
                    <BowlFace bowl={item.id} className="bowl-key-face" />
                    <span className="bowl-name">{item.name}</span>
                    <span className="bowl-hz">{shownHz(item.hz)} Hz</span>
                    
                  </button>
                );
              })}
            </div>
          )}
          <div className="instrument-center">
            <button
              type="button"
                            onClick={() => play(selected)}
              className="bowl-hero"
              aria-label={`Suona ${bowl.name}, ${shownHz(bowl.hz)} hertz`}
            >
              <span className="hit-fx">
                {photoTest && selected === "thadobati" ? (
                  <BowlPhotoHero bowl={selected} hits={hits} />
                ) : (
                  <Bowl3D
                    bowl={selected}
                    hits={hits}
                    hz={bowl.hz}
                    angleRef={strikeAngle}
                    onRubStart={() => {
                      dismissHint();
                      void unlock();
                      startRub(selected);
                    }}
                    onRub={updateRub}
                    onRubEnd={() => stopRub()}
                    onDamp={() => damp(selected)}
                    externalRub={rubbingRef}
                  />
                )}
              </span>
            </button>
            <p className="center-frequency">
              {shownHz(bowl.hz)}
              <span>Hz</span>
            </p>
            <h2 className="center-name">{bowl.name}</h2>
            {hint && (
              <p className="scene-hint">Tocca il bordo · sfrega piano in senso orario · dopo qualche secondo entra la seconda nota · tieni fermo per smorzare</p>
            )}
            {view === "pad" && (
              <BowlTop
                bowl={selected}
                hits={hits}
                angleRef={strikeAngle}
                rubRef={rubbingRef}
                onStrike={() => {
                  dismissHint();
                  play(selected);
                }}
                onRubStart={() => {
                  dismissHint();
                  void unlock();
                  startRub(selected);
                }}
                onRub={updateRub}
                onRubEnd={() => stopRub()}
                onDamp={() => damp(selected)}
              />
            )}
          </div>
        </div>
        )}

        {mode === "ascolta" && (
          <div className="path-grid mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PATHS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={path === item.id}
                onClick={() => setPath(item.id)}
                className={`path-card ${path === item.id ? "is-active" : ""}`}
              >
                <span>{item.title}</span>
                <small>{item.detail}</small>
              </button>
            ))}
          </div>
        )}
        {mode === "ascolta" && (
          <div className="song-section mt-4">
            <p className="song-heading">Brani pronti</p>
            <div className="path-grid grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SONGS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={path === item.id}
                  disabled={programStarted}
                  onClick={() => setPath(item.id)}
                  className={`path-card ${path === item.id ? "is-active" : ""}`}
                >
                  <span>{item.title}</span>
                  <small>{item.detail}</small>
                  <small className="song-length">{Math.round(makeSong(item.id).durationMs / 60_000)} min</small>
                </button>
              ))}
            </div>
          </div>
        )}
        {mode === "ascolta" && path === "parametrica" && (
          <div className="composition-controls mt-4 grid gap-4 sm:grid-cols-2">
            <label className="control-label">
              Densità <span>{density}%</span>
              <input
                type="range"
                min="10"
                max="90"
                step="5"
                value={density}
                onChange={(e) => setDensity(Number(e.target.value))}
              />
            </label>
            <label className="control-label">
              Intervallo <span>{(interval / 1000).toFixed(1)} s</span>
              <input
                type="range"
                min="4000"
                max="18000"
                step="1000"
                value={interval}
                onChange={(e) => setInterval(Number(e.target.value))}
              />
            </label>
            <label className="control-label sm:col-span-2">
              Ambiente <span>{waterLevel}%</span>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={waterLevel}
                onChange={(e) => setWaterLevel(Number(e.target.value))}
              />
            </label>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-xs text-mist">Campane incluse</legend>
              <div className="flex flex-wrap gap-2">
                {BOWLS.map((item) => (
                  <label key={item.id} className="bowl-check">
                    <input
                      type="checkbox"
                      checked={usedBowls.includes(item.id)}
                      onChange={(e) =>
                        setUsedBowls((old) =>
                          e.target.checked
                            ? [...old, item.id]
                            : old.length > 1
                              ? old.filter((id) => id !== item.id)
                              : old,
                        )
                      }
                    />
                    {item.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-xs text-mist sm:col-span-2">
              La stessa combinazione di durata e parametri genera sempre la stessa sequenza (
              {composition.length} suoni).
            </p>
          </div>
        )}
      </section>
      <section className="controls-panel mt-4 rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {mode === "suona" ? (
            <>
              <button
                type="button"
                aria-pressed={holding}
                onClick={toggleHold}
                className={`control-button ${holding ? "is-active" : ""}`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="8" />
                  <circle cx="12" cy="12" r="3" fill="currentColor" />
                </svg>
                {holding ? "Rilascia" : "Tieni"}
                
              </button>
              <button type="button" onClick={hush} className="control-button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="3" />
                </svg>
                Silenzio
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={programStarted ? togglePause : startPath}
                className="control-button is-primary"
              >
                {programStarted ? (pausedAt ? "Riprendi" : "Pausa") : isSong(path) ? "Suona brano" : "Avvia percorso"}

              </button>
              <button type="button" onClick={hush} className="control-button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="3" />
                </svg>
                Silenzio
              </button>
            </>
          )}
          <label className="control-label volume-control">
            Volume <span>{volume}%</span>
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              aria-label="Volume generale"
              style={{ "--v": `${volume}%` } as CSSProperties}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </label>
          <div className="select-row" style={{ gridTemplateColumns: mode === "suona" ? "1fr 1fr" : "1fr 1fr 1fr" }}>
            {mode === "suona" && (
              <ChipSelect
                label="Vista"
                value={view}
                options={[
                  { id: "campana", label: "Solo campana" },
                  { id: "pad", label: "Con pad" },
                ]}
                onChange={(id) => setView(id as "campana" | "pad")}
              />
            )}
            <ChipSelect
              label="Durata"
              value={duration}
              options={DURATIONS.map((item) => ({
                id: item.id,
                label: item.label
                  .replace(" minuti", " min")
                  .replace(" minuto", " min")
                  .replace(" ore", " h")
                  .replace(" ora", " h"),
              }))}
              onChange={(id) => setDurationAndDeadline(id as DurationId)}
            />
            <ChipSelect
              label="Tono"
              value={pitch}
              options={[
                { id: "profondo", label: "Profondo" },
                { id: "grave", label: "Grave" },
                { id: "432", label: "432 Hz" },
              ]}
              onChange={(id) => setPitch(id as "profondo" | "grave" | "432")}
            />
            <ChipSelect
              label="Ambiente"
              value={ambient}
              options={AMBIENTS}
              onChange={(id) => chooseAmbient(id as AmbientKind)}
            />
          </div>
        </div>
        {remaining !== null && (
          <div className="mt-3">
            <div className="timer-track">
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-center font-display text-2xl text-parchment tabular-nums">
              {formatRemaining(pausedAt ? endsAt! - pausedAt : remaining)}{" "}
              <span className="font-sans text-xs text-mist">residui</span>
            </p>
          </div>
        )}
        {done && (
          <p className="mt-3 text-center font-display text-2xl text-parchment">
            Il silenzio, con una dissolvenza di otto secondi.
          </p>
        )}
      </section>
      {mode === "ascolta" && (
        <footer className="mt-4 text-center text-xs text-mist">{`Ambiente ${waterLevel}%`}</footer>
      )}
    </main>
  );
}
