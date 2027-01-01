import { useEffect, useRef, type MutableRefObject } from "react";
import { SHAPES } from "@/components/bowl-shapes";
import type { BowlId } from "@/lib/bowls";
import { pointerStrikeLevel } from "@/lib/strike-level";

/**
 * Vista dall'alto della campana: un cerchio preciso su cui girare con il dito o il mouse.
 * Condivide l'angolo con la campana 3D: toccando colpisci, trascinando sfreghi, tenendo fermo smorzi.
 */
export function BowlTop({
  bowl,
  hits,
  angleRef,
  rubRef,
  onStrike,
  onRubStart,
  onRub,
  onRubEnd,
  onDamp,
}: {
  bowl: BowlId;
  hits: number;
  angleRef: MutableRefObject<number>;
  rubRef: MutableRefObject<boolean>;
  onStrike: (level: number) => void;
  onRubStart: () => void;
  onRub: (speed: number, angle: number, pressure: number) => void;
  onRubEnd: () => void;
  onDamp: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ bowl, hits, onStrike, onRubStart, onRub, onRubEnd, onDamp });
  useEffect(() => {
    live.current = { bowl, hits, onStrike, onRubStart, onRub, onRubEnd, onDamp };
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const SIZE = 180;
    // Risoluzione x3: la vista dall'alto ora è grande, al centro della schermata.
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * 3;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    g.scale(dpr, dpr);
    const c = SIZE / 2;
    const R = 62;
    let dragging = false;
    let rubbing = false;
    let moved = false;
    let travelled = 0;
    let lastA = 0;
    let lastT = 0;
    let speed = 0;
    let pressure = 0.5;
    let strikeLevel = 1;
    let dampTimer = 0;
    let seenHits = live.current.hits;
    let ripple = -1;

    const angleOf = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * SIZE - c;
      const y = ((e.clientY - r.top) / r.height) * SIZE - c;
      return Math.atan2(y, x);
    };
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

    const down = (e: PointerEvent) => {
      strikeLevel = pointerStrikeLevel(e, canvas);
      dragging = true;
      rubbing = false;
      moved = false;
      travelled = 0;
      speed = 0;
      angleRef.current = angleOf(e);
      lastA = angleRef.current;
      lastT = performance.now();
      canvas.setPointerCapture(e.pointerId);
      window.clearTimeout(dampTimer);
      dampTimer = window.setTimeout(() => {
        if (dragging && !rubbing && travelled < 0.15) {
          moved = true;
          live.current.onDamp();
        }
      }, 420);
    };
    const move = (e: PointerEvent) => {
      const a = angleOf(e);
      if (!dragging) {
        angleRef.current = a;
        return;
      }
      angleRef.current = a;
      pressure = e.pointerType === "mouse" ? 0.5 : e.pressure || 0.5;
      const now = performance.now();
      const dth = Math.abs(wrap(a - lastA));
      const dt = Math.max(0.008, (now - lastT) / 1000);
      lastA = a;
      lastT = now;
      travelled += dth;
      speed = speed * 0.7 + (dth / dt) * 0.3;
      if (!rubbing && travelled > 0.25) {
        rubbing = true;
        moved = true;
        rubRef.current = true;
        live.current.onRubStart();
      }
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      window.clearTimeout(dampTimer);
      if (rubbing) {
        rubbing = false;
        rubRef.current = false;
        live.current.onRubEnd();
      } else if (!moved) {
        live.current.onStrike(strikeLevel);
      }
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden) return;
      if (rubbing) {
        if (now - lastT > 80) speed *= 0.9;
        live.current.onRub(speed, angleRef.current, pressure);
      }
      if (live.current.hits !== seenHits) {
        seenHits = live.current.hits;
        ripple = now;
      }
      void last;
      last = now;
      const shape = SHAPES[live.current.bowl];
      const tone = shape.color;
      g.clearRect(0, 0, SIZE, SIZE);
      // base e ombra
      const sh = g.createRadialGradient(c, c + 6, R * 0.8, c, c + 6, R * 1.35);
      sh.addColorStop(0, "rgba(0,0,0,.55)");
      sh.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = sh;
      g.fillRect(0, 0, SIZE, SIZE);
      // corpo visto dall'alto: bordo, parete, fondo
      const body = g.createRadialGradient(c - 14, c - 18, 6, c, c, R + 6);
      body.addColorStop(0, "#fff0cf");
      body.addColorStop(0.18, tone);
      body.addColorStop(0.62, shade(tone, 0.45));
      body.addColorStop(0.86, shade(tone, 0.8));
      body.addColorStop(1, shade(tone, 1.15));
      g.beginPath();
      g.arc(c, c, R, 0, Math.PI * 2);
      g.fillStyle = body;
      g.fill();
      g.lineWidth = 6;
      const rim = g.createLinearGradient(c - R, c - R, c + R, c + R);
      rim.addColorStop(0, "#fff1d2");
      rim.addColorStop(0.5, shade(tone, 1.1));
      rim.addColorStop(1, shade(tone, 0.55));
      g.strokeStyle = rim;
      g.beginPath();
      g.arc(c, c, R - 2, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 1;
      g.strokeStyle = "rgba(0,0,0,.35)";
      g.beginPath();
      g.arc(c, c, R * 0.62, 0, Math.PI * 2);
      g.stroke();
      // onda dopo il colpo
      if (ripple > 0) {
        const t = (now - ripple) / 900;
        if (t < 1) {
          g.strokeStyle = `rgba(255,214,150,${0.6 * (1 - t)})`;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(c, c, R * (0.3 + 0.75 * t), 0, Math.PI * 2);
          g.stroke();
        } else ripple = -1;
      }
      // batacchio
      const a = angleRef.current;
      const press = rubbing || rubRef.current ? 0 : 10;
      const rx = c + Math.cos(a) * (R + 4 + press);
      const ry = c + Math.sin(a) * (R + 4 + press);
      g.strokeStyle = "#c97d3a";
      g.lineWidth = 6;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(c + Math.cos(a) * (R + 26), c + Math.sin(a) * (R + 26));
      g.stroke();
      const ball = g.createRadialGradient(rx - 3, ry - 3, 1, rx, ry, 11);
      ball.addColorStop(0, "#7a4d33");
      ball.addColorStop(1, "#24160e");
      g.fillStyle = ball;
      g.beginPath();
      g.arc(rx, ry, 10, 0, Math.PI * 2);
      g.fill();
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(dampTimer);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      if (rubbing) {
        rubRef.current = false;
        live.current.onRubEnd();
      }
    };
  }, [angleRef, rubRef]);

  return (
    <canvas
      ref={ref}
      className="top-view"
      role="img"
      aria-label="Vista dall'alto della campana: tocca, trascina o tieni fermo sul bordo"
    />
  );
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
