import type { BowlId } from "@/lib/bowls";

export type PathId = "riposo" | "respiro" | "concentrazione" | "parametrica";
export type CompositionEvent = { at: number; id: BowlId; level: number };

const IDS: BowlId[] = ["ultabati", "jambati", "lingam", "thadobati", "manipuri", "mani", "naga"];
const PROFILES: Record<Exclude<PathId, "parametrica">, { interval: number; order: number[] }> = {
  riposo: { interval: 15000, order: [0, 1, 0, 2, 1, 3, 0, 2, 4, 1, 3, 0] },
  respiro: { interval: 9000, order: [3, 1, 3, 2, 4, 3, 1, 5, 3, 2, 6, 3] },
  concentrazione: { interval: 7000, order: [0, 3, 1, 4, 2, 5, 3, 6, 2, 4, 1, 3] },
};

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
}) {
  const duration = options.minutes * 60_000;
  const fade = Math.min(12_000, duration * 0.12);
  const events: CompositionEvent[] = [];
  if (options.path !== "parametrica") {
    const profile = PROFILES[options.path];
    let index = 0;
    for (let at = 5_000; at < duration - fade; at += profile.interval) {
      const fraction = at / duration;
      const swell = fraction < 0.16 ? 0.38 + fraction * 2.5 : fraction > 0.76 ? 0.88 : 0.72 + (index % 3) * 0.08;
      events.push({ at, id: IDS[profile.order[index % profile.order.length]!]!, level: Math.min(1, swell) });
      index += 1;
    }
  } else {
    const pool: BowlId[] = options.bowls.length ? options.bowls : ["thadobati"];
    const step = Math.max(3500, options.interval);
    const next = random(hash(`${options.minutes}|${options.density}|${step}|${[...pool].sort().join(",")}`));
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


