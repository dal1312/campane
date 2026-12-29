import type { BowlId } from "@/lib/bowls";
import { isSong, makeSong, type SongId } from "./songs.ts";

export type PathId = "riposo" | "respiro" | "concentrazione" | "tappeto" | "parametrica" | SongId;
export type CompositionEvent = { at: number; id: BowlId; level: number };

const IDS: BowlId[] = ["ultabati", "jambati", "lingam", "thadobati", "manipuri", "mani", "naga"];
type Gesture = "single" | "toll" | "answer" | "rise" | "fall" | "breath" | "dyad";
type Style = { gap: [number, number]; weights: Record<Gesture, number>; reach: number };
/** Carattere di ogni percorso: pausa media tra i gesti, gesti preferiti, quanto salire verso le campane acute. */
const STYLES: Record<"riposo" | "respiro" | "concentrazione", Style> = {
  riposo: {
    gap: [10_000, 19_000],
    weights: { single: 0.32, toll: 0.24, answer: 0.2, fall: 0.16, rise: 0.04, breath: 0.04, dyad: 0 },
    reach: 4,
  },
  respiro: {
    gap: [6_000, 11_000],
    weights: { single: 0.16, toll: 0.1, answer: 0.22, fall: 0.08, rise: 0.12, breath: 0.32, dyad: 0 },
    reach: 5,
  },
  concentrazione: {
    gap: [4_500, 8_500],
    weights: { single: 0.12, toll: 0.12, answer: 0.24, fall: 0.1, rise: 0.22, breath: 0, dyad: 0.2 },
    reach: 6,
  },
};
/** Coppie consonanti tra campane (indici in ordine di altezza): quinte, quarte, ottave. */
const PAIRS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [3, 6], [2, 5], [3, 5], [1, 6], [4, 6],
];

/** Curva di una sessione: parte quasi in silenzio, sale fino a un culmine (circa due terzi) e torna calma. */
export function sessionCurve(f: number) {
  const smooth = (a: number, b: number, x: number) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  return 0.3 + 0.62 * smooth(0, 0.62, f) * (1 - 0.8 * smooth(0.66, 1, f));
}

function hash(value: string) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return result >>> 0;
}

function random(seed: number) {
  let state = seed || 1;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeComposition(options: {
  path: PathId;
  minutes: number;
  density: number;
  interval: number;
  bowls: BowlId[];
  /** Varia la sequenza a parità degli altri parametri (usato dal flusso continuo). */
  seed?: number;
}) {
  if (isSong(options.path)) return makeSong(options.path).events;
  const duration = options.minutes * 60_000;
  const fade = Math.min(12_000, duration * 0.12);
  const events: CompositionEvent[] = [];
  if (options.path === "tappeto") {
    // tappeto: tre campane gravi sempre accese (le code si sovrappongono) e, verso il culmine, due piu alte.
    // Ogni voce ha un suo respiro lento di 20-35 secondi: il volume sale e scende come nelle sessioni vere.
    const next = random(hash(`tappeto|${options.minutes}${options.seed ? `|${options.seed}` : ""}`));
    const end = duration - fade;
    const voices = [
      { rank: 0, period: 15_000, swell: 31_000, from: 0, to: 1, weight: 1 },
      { rank: 1, period: 12_500, swell: 23_000, from: 0, to: 1, weight: 0.9 },
      { rank: 2, period: 17_000, swell: 27_000, from: 0.04, to: 0.96, weight: 0.8 },
      { rank: 3, period: 19_000, swell: 33_000, from: 0.25, to: 0.85, weight: 0.7 },
      { rank: 4, period: 25_000, swell: 21_000, from: 0.45, to: 0.76, weight: 0.5 },
    ];
    for (const voice of voices) {
      const phase = next() * Math.PI * 2;
      for (let at = 5_000 + next() * voice.period; at < end; at += voice.period * (0.85 + next() * 0.3)) {
        const f = at / duration;
        if (f < voice.from || f > voice.to) continue;
        const swell = 0.5 + 0.5 * Math.sin((at / voice.swell) * Math.PI * 2 + phase);
        const level = (0.2 + 0.5 * swell) * voice.weight * (0.35 + 0.65 * sessionCurve(f));
        events.push({ at: Math.round(at), id: IDS[voice.rank]!, level: Math.min(1, Math.max(0.12, level)) });
      }
    }
  } else if (options.path !== "parametrica") {
    const style = STYLES[options.path];
    const next = random(hash(`${options.path}|${options.minutes}${options.seed ? `|${options.seed}` : ""}`));
    const end = duration - fade;
    const phaseAt = (t: number) => {
      const f = t / duration;
      return f < 0.16 ? "arrivo" : f < 0.48 ? "sviluppo" : f < 0.72 ? "culmine" : "ritorno";
    };
    const reachFor = (phase: string) =>
      phase === "arrivo" ? 2 : phase === "sviluppo" ? Math.min(style.reach, 4) : phase === "culmine" ? style.reach : 3;
    const gapMul = { arrivo: 1.4, sviluppo: 1, culmine: 0.78, ritorno: 1.3 } as const;
    // il volume segue una curva continua (silenzio, salita, culmine, calma), non quattro gradini
    const levelFor = () => sessionCurve(t / duration) + (next() - 0.5) * 0.12;
    const rank = (max: number, min = 0) => min + Math.floor(next() * (max - min + 1));
    let last = -1;
    let lastGesture: Gesture | "" = "";
    let t = 5_000;
    let clusterLeft = 2 + Math.floor(next() * 3);
    let first = true;
    const push = (at: number, r: number, level: number) => {
      const jitter = first ? 0 : (next() - 0.5) * 240;
      first = false;
      const time = Math.round(Math.max(5_000, at + jitter));
      if (time < end) events.push({ at: time, id: IDS[r]!, level: Math.min(1, Math.max(0.12, level)) });
    };
    while (t < end) {
      const phase = phaseAt(t);
      const reach = reachFor(phase);
      // scelta del gesto: pesi del percorso, mai lo stesso gesto due volte di fila
      const weights = { ...style.weights };
      if (phase === "arrivo") { weights.rise = 0; weights.dyad = 0; }
      if (phase === "ritorno") { weights.rise *= 0.3; weights.fall *= 2; weights.toll *= 1.5; }
      if (phase === "culmine") { weights.rise *= 1.6; weights.answer *= 1.3; }
      if (lastGesture) weights[lastGesture] = 0;
      const sum = Object.values(weights).reduce((x, y) => x + y, 0);
      let pick = next() * sum;
      let gesture: Gesture = "single";
      for (const [name, weight] of Object.entries(weights) as [Gesture, number][]) {
        pick -= weight;
        if (pick <= 0) { gesture = name; break; }
      }
      const level = levelFor();
      let span = 0;
      let r = rank(reach);
      if (r === last) r = (r + 1) % (reach + 1);
      if (gesture === "single") {
        push(t, r, level);
      } else if (gesture === "toll") {
        const step = 3_800 + next() * 2_600;
        for (let i = 0; i < 3; i += 1) push(t + i * step, r, level * [1, 0.72, 0.5][i]!);
        span = step * 2;
      } else if (gesture === "answer" || gesture === "dyad") {
        const options = PAIRS.filter(([x, y]) => y <= reach && x <= reach);
        const [low, high] = options[Math.floor(next() * options.length)] ?? [0, 1];
        const flip = next() > 0.65;
        const [x, y] = flip ? [high, low] : [low, high];
        const delay = gesture === "dyad" ? 300 + next() * 250 : 3_200 + next() * 3_000;
        push(t, x, level);
        push(t + delay, y, level * (gesture === "dyad" ? 0.9 : 0.78));
        span = delay;
        r = y;
      } else if (gesture === "rise" || gesture === "fall") {
        const count = 3 + Math.floor(next() * 2);
        const top = Math.max(count - 1, reach);
        const start = gesture === "rise" ? Math.max(0, top - count + 1 - Math.floor(next() * 2)) : Math.max(0, top - Math.floor(next() * 2));
        const step = 2_300 + next() * 1_400;
        for (let i = 0; i < count; i += 1) {
          const rr = gesture === "rise" ? Math.min(6, start + i) : Math.max(0, start - i);
          const shape = gesture === "rise" ? 0.7 + (i / count) * 0.45 : 1.05 - (i / count) * 0.5;
          push(t + i * step, rr, level * shape);
          r = rr;
        }
        span = step * (count - 1);
      } else {
        // respiro: due campane vicine alternate, come inspiro ed espiro
        const a = Math.max(1, Math.min(rank(reach, 1), reach));
        const b = Math.max(0, a - 1 - Math.floor(next() * 2));
        const step = 4_800 + next() * 1_600;
        for (let i = 0; i < 4; i += 1) push(t + i * step, i % 2 === 0 ? a : b, level * (i % 2 === 0 ? 1 : 0.72));
        span = step * 3;
        r = b;
      }
      last = r;
      lastGesture = gesture;
      let gap = style.gap[0] + next() * (style.gap[1] - style.gap[0]);
      gap *= gapMul[phase as keyof typeof gapMul];
      // dopo un gruppo di 2-4 gesti un silenzio vero, in cui si sente spegnersi la coda
      clusterLeft -= 1;
      if (clusterLeft <= 0) {
        gap += (16_000 + next() * 18_000) * (phase === "culmine" ? 0.6 : 1);
        clusterLeft = 2 + Math.floor(next() * 3);
      }
      t += span + gap;
    }
  } else {
    const pool: BowlId[] = options.bowls.length ? options.bowls : ["thadobati"];
    const step = Math.max(3500, options.interval);
    const next = random(hash(`${options.minutes}|${options.density}|${step}|${[...pool].sort().join(",")}${options.seed ? `|${options.seed}` : ""}`));
    for (let at = 5_000; at < duration - fade; at += step) {
      if (next() > options.density) continue;
      const fraction = at / duration;
      events.push({ at, id: pool[Math.floor(next() * pool.length)]!, level: fraction < 0.16 ? 0.45 + fraction : fraction > 0.76 ? 0.68 : 0.72 });
    }
  }
  const ids: BowlId[] = options.path === "parametrica" ? options.bowls.length ? options.bowls : ["thadobati"] : IDS;
  events.push({ at: Math.max(0, duration - fade), id: ids[0]!, level: 0.48 });
  events.push({ at: Math.max(0, duration - fade / 2), id: ids[0]!, level: 0.22 });
  return events.sort((a, b) => a.at - b.at);
}



const ENDLESS_MS = 6 * 60 * 60_000;
/**
 * Flusso continuo: un percorso dopo l'altro, ogni volta con una sequenza nuova
 * (arrivo, culmine, ritorno e un respiro di silenzio), per circa sei ore.
 * Un brano pronto viene invece ripetuto con una lunga pausa tra un giro e l'altro.
 */
export function makeEndless(options: { path: PathId; density: number; interval: number; bowls: BowlId[] }) {
  const events: CompositionEvent[] = [];
  if (isSong(options.path)) {
    const song = makeSong(options.path);
    const lap = song.durationMs + 20_000;
    for (let i = 0; i * lap < ENDLESS_MS; i += 1) {
      for (const event of song.events) events.push({ ...event, at: event.at + i * lap });
    }
    return events;
  }
  const minutes = 12;
  const chunk = minutes * 60_000 + 15_000;
  for (let i = 0; i * chunk < ENDLESS_MS; i += 1) {
    for (const event of makeComposition({ ...options, minutes, seed: i + 1 })) events.push({ ...event, at: event.at + i * chunk });
  }
  return events;
}
