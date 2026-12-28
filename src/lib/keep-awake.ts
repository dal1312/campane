import { useEffect, useRef } from "react";

/** Tiene lo schermo acceso finché `active` è vero (Screen Wake Lock, se disponibile). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    async function request() {
      if (document.visibilityState !== "visible" || lock) return;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void sentinel.release();
          return;
        }
        lock = sentinel;
        sentinel.addEventListener("release", () => {
          if (lock === sentinel) lock = null;
        });
      } catch {
        /* Non concesso (risparmio energetico, permessi): la sessione continua comunque. */
      }
    }
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [active]);
}

/** Mostra i comandi play/pausa nelle notifiche e sul blocco schermo (Media Session). */
export function useMediaSession(options: {
  active: boolean;
  paused: boolean;
  onToggle: () => void;
}) {
  const latest = useRef(options);
  latest.current = options;
  useEffect(() => {
    if (!options.active || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    try {
      session.metadata = new MediaMetadata({ title: "Campane", artist: "432 Hz" });
      session.setActionHandler("pause", () => {
        if (!latest.current.paused) latest.current.onToggle();
      });
      session.setActionHandler("play", () => {
        if (latest.current.paused) latest.current.onToggle();
      });
    } catch {
      /* Media Session non supportata del tutto. */
    }
    return () => {
      try {
        session.setActionHandler("pause", null);
        session.setActionHandler("play", null);
        session.metadata = null;
      } catch {
        /* no-op */
      }
    };
  }, [options.active]);
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = options.active
      ? options.paused
        ? "paused"
        : "playing"
      : "none";
  }, [options.active, options.paused]);
}
