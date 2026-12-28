import type { CompositionEvent } from "@/lib/compositions";

/** Quanto in anticipo i colpi vengono consegnati al clock audio (ms). */
const LOOKAHEAD_MS = 2000;
/** Un colpo in ritardo di più di questo (ms) viene saltato, non suonato in ritardo. */
const STALE_MS = 1500;
const TICK_MS = 250;

/**
 * Metronomo che non soffre del throttling dei timer delle schede in background:
 * usa un Web Worker e, se non disponibile o bloccato, ripiega su setInterval.
 */
export function createTicker(callback: () => void, ms: number): () => void {
  let stopped = false;
  let worker: Worker | null = null;
  let fallback: number | null = null;
  let url: string | null = null;
  const startFallback = () => {
    if (stopped || fallback !== null) return;
    fallback = window.setInterval(callback, ms);
  };
  try {
    url = URL.createObjectURL(
      new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: "text/javascript" }),
    );
    worker = new Worker(url);
    worker.onmessage = () => {
      if (!stopped) callback();
    };
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
      startFallback();
    };
  } catch {
    startFallback();
  }
  return () => {
    if (stopped) return;
    stopped = true;
    worker?.terminate();
    if (fallback !== null) window.clearInterval(fallback);
    if (url) URL.revokeObjectURL(url);
  };
}

export type ProgramHandlers = {
  /** Consegna il colpo al clock audio, da suonare tra `delaySec` secondi. */
  play: (event: CompositionEvent, delaySec: number) => void;
  /** Aggiorna l'interfaccia nel momento in cui il colpo suona. */
  show: (event: CompositionEvent) => void;
  /** Il tempo del programma è esaurito. */
  finish: () => void;
};

/**
 * Esegue una composizione: i colpi sono pianificati sul clock audio con un breve
 * anticipo, quindi restano precisi anche se i timer della pagina rallentano.
 * Restituisce la funzione che ferma il programma.
 */
export function runProgram(
  events: CompositionEvent[],
  elapsedMs: number,
  totalMs: number,
  handlers: ProgramHandlers,
): () => void {
  const origin = Date.now() - elapsedMs;
  let index = events.findIndex((event) => event.at >= elapsedMs);
  if (index < 0) index = events.length;
  const timers = new Set<number>();
  let ended = false;
  let stopTicker: () => void = () => {};

  function stop() {
    ended = true;
    stopTicker();
    timers.forEach((timer) => window.clearTimeout(timer));
    timers.clear();
  }

  stopTicker = createTicker(() => {
    if (ended) return;
    const elapsed = Date.now() - origin;
    while (index < events.length && events[index]!.at <= elapsed + LOOKAHEAD_MS) {
      const event = events[index]!;
      index += 1;
      const wait = event.at - elapsed;
      if (wait < -STALE_MS) continue;
      const delay = Math.max(0, wait);
      handlers.play(event, delay / 1000);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (!ended) handlers.show(event);
      }, delay);
      timers.add(timer);
    }
    if (elapsed >= totalMs) {
      stop();
      handlers.finish();
    }
  }, TICK_MS);

  return stop;
}
