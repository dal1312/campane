import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  BOWL_BY_ID,
  BOWLS,
  FUNDAMENTAL_HZ,
  fadeOut,
  setMaster,
  setSustain,
  setWater,
  silence,
  startWater,
  strike,
  unlock,
  type BowlId,
} from "@/lib/bowls";
import { makeComposition, type PathId } from "@/lib/compositions";

const PREFS_KEY = "campane-prefs";
const DURATIONS = [
  { id: "libero", label: "Libero", minutes: 0 },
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
  { id: "parametrica", title: "Componi", detail: "Una sequenza locale, ripetibile" },
];
const DEFAULT_BOWLS: BowlId[] = BOWLS.map((b) => b.id);
function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
}
function BowlFace({ className = "w-48 sm:w-60" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const metal = `metal-${uid}`;
  const well = `well-${uid}`;
  return (
    <svg viewBox="0 0 240 150" className={`bowl-face ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={metal} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#f3e2cf" />
          <stop offset="32%" stopColor="#d7a57a" />
          <stop offset="100%" stopColor="#6b4630" />
        </linearGradient>
        <radialGradient id={well} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#24180f" />
          <stop offset="100%" stopColor="#070806" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="128" rx="74" ry="7" fill="#000" opacity=".28" />
      <path d="M46 78c10 36 36 50 74 50s64-14 74-50" fill={`url(#${metal})`} />
      <ellipse cx="120" cy="78" rx="90" ry="22" fill={`url(#${metal})`} />
      <ellipse cx="120" cy="76" rx="64" ry="14" fill={`url(#${well})`} />
      <ellipse
        cx="120"
        cy="68"
        rx="72"
        ry="7"
        fill="none"
        stroke="#f4ecdf"
        strokeOpacity=".7"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function Temple() {
  const [mode, setMode] = useState<"suona" | "ascolta">("suona");
  const [selected, setSelected] = useState<BowlId>("thadobati");
  const [held, setHeld] = useState<BowlId[]>([]);
  const [sounding, setSounding] = useState<BowlId[]>([]);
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
  const [path, setPath] = useState<PathId>("riposo");
  const [density, setDensity] = useState(50);
  const [interval, setInterval] = useState(9000);
  const [usedBowls, setUsedBowls] = useState<BowlId[]>(DEFAULT_BOWLS);
  const [programStarted, setProgramStarted] = useState(false);
  const pressedKeys = useRef(new Set<string>());
  const schedule = useRef<number[]>([]);
  const soundTimers = useRef(new Map<BowlId, number>());
  const programEvents = useRef<ReturnType<typeof makeComposition>>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const prefs = JSON.parse(raw) as {
        volume?: unknown;
        duration?: unknown;
        waterLevel?: unknown;
        density?: unknown;
        interval?: unknown;
        path?: unknown;
        bowls?: unknown;
      };
      if (typeof prefs.volume === "number" && Number.isFinite(prefs.volume))
        setVolume(Math.max(0, Math.min(100, prefs.volume)));
      if (typeof prefs.waterLevel === "number" && Number.isFinite(prefs.waterLevel))
        setWaterLevel(Math.max(0, Math.min(100, prefs.waterLevel)));
      if (typeof prefs.density === "number" && Number.isFinite(prefs.density))
        setDensity(Math.max(10, Math.min(90, prefs.density)));
      if (typeof prefs.interval === "number" && Number.isFinite(prefs.interval))
        setInterval(Math.max(4000, Math.min(18000, prefs.interval)));
      if (DURATIONS.some((item) => item.id === prefs.duration))
        setDuration(prefs.duration as DurationId);
      if (PATHS.some((item) => item.id === prefs.path)) setPath(prefs.path as PathId);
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
        JSON.stringify({ volume, duration, waterLevel, density, interval, path, bowls: usedBowls }),
      );
    } catch {
      /* Preferenze facoltative: l'audio continua anche se lo storage non è scrivibile. */
    }
  }, [volume, duration, waterLevel, density, interval, path, usedBowls]);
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
      schedule.current.forEach(window.clearTimeout);
      soundTimers.current.forEach(window.clearTimeout);
    },
    [],
  );

  function markSounding(id: BowlId) {
    setSounding((current) => (current.includes(id) ? current : [...current, id]));
    const oldTimer = soundTimers.current.get(id);
    if (oldTimer) window.clearTimeout(oldTimer);
    soundTimers.current.set(
      id,
      window.setTimeout(() => {
        setSounding((current) => current.filter((item) => item !== id));
        soundTimers.current.delete(id);
      }, BOWL_BY_ID[id].decay * 1000),
    );
  }
  function startTimer() {
    if (startedAt !== null) return;
    const start = Date.now();
    setStartedAt(start);
    const minutes = DURATIONS.find((item) => item.id === duration)?.minutes ?? 0;
    if (minutes) setEndsAt(start + minutes * 60_000);
  }
  function setDurationAndDeadline(next: DurationId) {
    setDuration(next);
    if (startedAt === null || done) return;
    const minutes = DURATIONS.find((item) => item.id === next)?.minutes ?? 0;
    setEndsAt(minutes ? startedAt + minutes * 60_000 : null);
    if (programStarted) {
      const length = minutes || 10;
      programEvents.current = makeComposition({
        path,
        minutes: length,
        density: density / 100,
        interval,
        bowls: usedBowls,
      });
      if (pausedAt === null) queueProgram(Date.now() - startedAt, length);
    }
  }
  function play(id: BowlId, level = 1) {
    void unlock();
    setSelected(id);
    setLastPlayed(id);
    setDone(false);
    startTimer();
    try {
      strike(id, level);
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
    schedule.current.forEach(window.clearTimeout);
    schedule.current = [];
  }
  function queueEvents(elapsed: number) {
    schedule.current = programEvents.current
      .filter((event) => event.at >= elapsed)
      .map((event) =>
        window.setTimeout(
          () => {
            setSelected(event.id);
            setLastPlayed(event.id);
            markSounding(event.id);
            try {
              strike(event.id, event.level);
            } catch {
              /* Uscita audio non disponibile. */
            }
          },
          Math.max(0, event.at - elapsed),
        ),
      );
  }
  function queueProgram(elapsed: number, minutes: number) {
    clearSchedule();
    queueEvents(elapsed);
    schedule.current.push(window.setTimeout(finish, Math.max(0, minutes * 60_000 - elapsed)));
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
    const minutes = selectedMinutes || 10;
    if (!selectedMinutes) {
      setDuration("10");
      setEndsAt(start + minutes * 60_000);
    }
    programEvents.current = makeComposition({
      path,
      minutes,
      density: density / 100,
      interval,
      bowls: usedBowls,
    });
    queueProgram(0, minutes);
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
        queueProgram(Date.now() - (startedAt + shift), selectedMinutes || 10);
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
  const pathInfo = PATHS.find((item) => item.id === path)!;
  const progress =
    endsAt && startedAt
      ? Math.min(100, Math.max(0, (((pausedAt ?? now) - startedAt) / (endsAt - startedAt)) * 100))
      : 0;
  const durationMessage =
    startedAt === null
      ? "La durata scelta vale dalla prima campana."
      : "Durata aggiornata: il tempo trascorso resta invariato.";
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
          Campane <span className="ml-2 text-bronze/80">strumento contemplativo</span>
        </h1>
        <span className="text-xs text-mist tabular-nums">{FUNDAMENTAL_HZ} Hz</span>
      </header>
      <nav className="mode-tabs grid grid-cols-2" aria-label="Modalità">
        <button
          className={mode === "suona" ? "mode-tab is-active" : "mode-tab"}
          aria-pressed={mode === "suona"}
          onClick={() => setMode("suona")}
        >
          Suona <small>libera</small>
        </button>
        <button
          className={mode === "ascolta" ? "mode-tab is-active" : "mode-tab"}
          aria-pressed={mode === "ascolta"}
          onClick={() => setMode("ascolta")}
        >
          Ascolta <small>percorsi</small>
        </button>
      </nav>
      <section className="instrument-panel mt-4 rounded-2xl px-4 py-5 sm:px-6">
        <div
          className="flex min-h-8 items-center justify-between gap-3 text-sm text-mist"
          aria-live="polite"
        >
          <span className="status-label">
            {mode === "suona"
              ? sounding.includes(selected) || holding
                ? `In suono · ${bowl.name}`
                : "Campana selezionata"
              : programStarted
                ? `In ascolto · ${lastPlayed ? BOWL_BY_ID[lastPlayed].name : "avvio"}`
                : "Percorso sonoro"}
          </span>
          {remaining !== null && (
            <span className="remaining-label">
              {pausedAt ? "In pausa · " : "Residuo · "}
              {formatRemaining(pausedAt ? endsAt! - pausedAt : remaining)}
            </span>
          )}
        </div>
        <div
          className={`instrument-scene ${mode === "ascolta" ? "is-listening" : ""}`}
          aria-label={mode === "suona" ? "Campane selezionabili" : undefined}
        >
          <span
            className={
              sounding.includes(selected) && pausedAt === null
                ? "sound-halo is-ringing"
                : "sound-halo"
            }
          />
          {mode === "suona" && (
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
                    aria-label={`${item.name}, ${item.hz} hertz`}
                    onClick={() => play(item.id)}
                    className={`bowl-key ${active ? "is-selected" : ""}`}
                  >
                    <BowlFace className="bowl-key-face" />
                    <span className="bowl-name">{item.name}</span>
                    <span className="bowl-hz">{item.hz} Hz</span>
                    <span className="bowl-state">{on ? "tenuta" : ringing ? "suona" : ""}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="instrument-center">
            <button
              type="button"
              disabled={mode !== "suona"}
              onClick={() => play(selected)}
              className="bowl-hero"
              aria-label={
                mode === "suona"
                  ? `Suona ${bowl.name}, ${bowl.hz} hertz`
                  : `Campana corrente: ${bowl.name}, ${bowl.hz} hertz`
              }
            >
              <BowlFace className="center-bowl-face" />
            </button>
            <p className="center-frequency">
              {bowl.hz}
              <span>Hz</span>
            </p>
            <h2 className="center-name">{bowl.name}</h2>
            <p className="center-role">{bowl.role}</p>
          </div>
        </div>
        <p className="scene-caption">
          {mode === "suona"
            ? "Seleziona una campana · tastiera disponibile"
            : `${pathInfo.title} · ${pathInfo.detail}`}
        </p>
        {mode === "ascolta" && (
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
              Acqua <span>{waterLevel}%</span>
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
                {holding ? "Rilascia" : "Tieni"}
                <small>{bowl.name}</small>
              </button>
              <button type="button" onClick={hush} className="control-button">
                Silenzio<small>ferma tutto</small>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={programStarted ? togglePause : startPath}
                className="control-button is-primary"
              >
                {programStarted ? (pausedAt ? "Riprendi" : "Pausa") : "Avvia percorso"}
                <small>
                  {programStarted
                    ? pausedAt
                      ? "continua l’ascolto"
                      : "metti in pausa"
                    : pathInfo.title}
                </small>
              </button>
              <button type="button" onClick={hush} className="control-button">
                Silenzio<small>ferma tutto</small>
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
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </label>
          <label className="control-label duration-control">
            Durata{" "}
            <select
              value={duration}
              onChange={(e) => setDurationAndDeadline(e.target.value as DurationId)}
            >
              {DURATIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-mist">{durationMessage}</p>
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
      <footer className="mt-4 text-center text-xs text-mist">
        {mode === "suona"
          ? "Accordatura originale · senza scala imposta"
          : `Percorsi locali · acqua ${waterLevel}% · nessuna rete`}
      </footer>
    </main>
  );
}
