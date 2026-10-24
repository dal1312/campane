export const FUNDAMENTAL_HZ = 432;

export const BOWLS = [
  { id: "ultabati", name: "Ultabati", hz: 144, role: "70–220 Hz · molto profonda", decay: 34, bright: 0.4, rim: 2.42, extra: 0, extraGain: 0 },
  { id: "jambati", name: "Jambati", hz: 216, role: "80–250 Hz · persistente", decay: 30, bright: 0.55, rim: 2.55, extra: 0, extraGain: 0 },
  { id: "lingam", name: "Lingam", hz: 288, role: "100–400 Hz · rilievo centrale", decay: 22, bright: 1.1, rim: 3.18, extra: 0, extraGain: 0 },
  { id: "thadobati", name: "Thadobati", hz: FUNDAMENTAL_HZ, role: "120–500 Hz · molti parziali", decay: 24, bright: 4.2, rim: 2.76, extra: 5.16, extraGain: 0.05 },
  { id: "manipuri", name: "Manipuri", hz: 540, role: "200–800 Hz · brillante", decay: 11, bright: 3.4, rim: 2.98, extra: 0, extraGain: 0 },
  { id: "mani", name: "Mani", hz: 576, role: "spessa · un armonico", decay: 16, bright: 1.3, rim: 2.18, extra: 0, extraGain: 0 },
  { id: "naga", name: "Naga", hz: 648, role: "300–1000 Hz · acuta", decay: 8, bright: 3.6, rim: 3.12, extra: 0, extraGain: 0 },
] as const;

export type BowlId = (typeof BOWLS)[number]["id"];

export const BOWL_BY_ID = Object.fromEntries(BOWLS.map((bowl) => [bowl.id, bowl])) as Record<
  BowlId,
  (typeof BOWLS)[number]
>;

const PARTIALS = [
  { ratio: 1, gain: 0.55, decay: 24, sing: true },
  { ratio: 1, gain: 0.4, decay: 22, sing: true, beat: 1 },
  { ratio: 2.76, gain: 0.035, decay: 1.8 },
] as const;

const FLOOR = 0.0001;

type Voice = {
  oscs: OscillatorNode[];
  gains: GainNode[];
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bed: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let waterBuffer: AudioBuffer | null = null;
const voices = new Map<BowlId, Voice>();
const sustaining = new Set<BowlId>();
let masterLevel = 0.72;
let waterMix = 0.62;
let inBath = false;
let bathTimers: number[] = [];
let bathPulse: number | null = null;
let water: {
  src: AudioBufferSourceNode;
  high: BiquadFilterNode;
  low: BiquadFilterNode;
  gain: GainNode;
  lfo: OscillatorNode;
} | null = null;

const BATH: { id: BowlId; at: number }[] = [
  { id: "ultabati", at: 0 },
  { id: "jambati", at: 8000 },
  { id: "lingam", at: 16000 },
  { id: "thadobati", at: 26000 },
  { id: "manipuri", at: 38000 },
  { id: "mani", at: 50000 },
  { id: "naga", at: 62000 },
];

function context(): AudioContext {
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = masterLevel;
    bed = ctx.createGain();
    bed.gain.value = masterLevel;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8;
    comp.knee.value = 12;
    comp.ratio.value = 1.6;
    comp.attack.value = 0.02;
    comp.release.value = 0.4;
    const delay = ctx.createDelay(0.08);
    delay.delayTime.value = 0.037;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 1800;
    master.connect(comp);
    master.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(comp);
    comp.connect(ctx.destination);
    bed.connect(ctx.destination);
  }
  return ctx;
}

export async function unlock(): Promise<void> {
  const audio = context();
  if (audio.state !== "running") await audio.resume();
}

function stopVoice(id: BowlId, fadeSec: number) {
  const voice = voices.get(id);
  const audio = ctx;
  if (!voice || !audio) return;
  voices.delete(id);
  const now = audio.currentTime;
  const end = now + fadeSec;
  for (const gain of voice.gains) {
    const current = Math.max(gain.gain.value, FLOOR);
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(current, now);
    gain.gain.exponentialRampToValueAtTime(FLOOR, end);
  }
  window.setTimeout(() => {
    for (const osc of voice.oscs) {
      try {
        osc.stop();
      } catch {
        /* already stopped */
      }
      osc.disconnect();
    }
    for (const gain of voice.gains) gain.disconnect();
  }, fadeSec * 1000 + 80);
}

export function strike(id: BowlId, velocity = 1) {
  const audio = context();
  const dest = master;
  if (!dest) return;
  if (audio.state !== "running") void audio.resume();
  stopVoice(id, 0.05);
  const bowl = BOWL_BY_ID[id];
  const now = audio.currentTime;
  const hold = sustaining.has(id);
  const oscs: OscillatorNode[] = [];
  const gains: GainNode[] = [];

  if (!noiseBuffer) {
    const length = Math.floor(audio.sampleRate * 0.14);
    noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const noise = audio.createBufferSource();
  noise.buffer = noiseBuffer;
  const tick = audio.createBiquadFilter();
  tick.type = "lowpass";
  tick.frequency.value = Math.min(2200, Math.max(240, bowl.hz * 2.4));
  const tickGain = audio.createGain();
  const bed = inBath ? 0.32 : 1;
  tickGain.gain.setValueAtTime(0.1 * bed, now);
  tickGain.gain.exponentialRampToValueAtTime(FLOOR, now + 0.12);
  noise.connect(tick);
  tick.connect(tickGain);
  tickGain.connect(dest);
  noise.start(now);
  noise.stop(now + 0.14);

  for (const partial of PARTIALS) {
    const osc = audio.createOscillator();
    osc.type = "sine";
    const beatHz = "beat" in partial ? 1.15 : 0;
    const ratio = partial.ratio === 1 ? 1 : bowl.rim;
    const freq = bowl.hz * ratio + beatHz;
    osc.frequency.value = freq;
    const gain = audio.createGain();
    const sing = "sing" in partial;
    const level = (partial.ratio === 1 ? partial.gain : partial.gain * bowl.bright) * bed * Math.min(1, Math.max(0.05, velocity));
    const decay = partial.ratio === 1 ? bowl.decay : partial.decay;
    gain.gain.setValueAtTime(FLOOR, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.012);
    if (hold && sing) {
      gain.gain.exponentialRampToValueAtTime(Math.max(level * 0.7, FLOOR), now + 3.4);
    } else {
      gain.gain.exponentialRampToValueAtTime(FLOOR, now + decay);
    }
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    if (!(hold && sing)) osc.stop(now + decay + 0.2);
    oscs.push(osc);
    gains.push(gain);
  }
  if (bowl.extra > 0) {
    const osc = audio.createOscillator();
    osc.type = "sine";
    osc.frequency.value = bowl.hz * bowl.extra;
    const gain = audio.createGain();
    const level = bowl.extraGain * bed * Math.min(1, Math.max(0.05, velocity));
    gain.gain.setValueAtTime(FLOOR, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(level, FLOOR), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(FLOOR, now + 2.2);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 2.4);
    oscs.push(osc);
    gains.push(gain);
  }
  voices.set(id, { oscs, gains });
}

export function setSustain(id: BowlId, on: boolean) {
  if (on) {
    sustaining.add(id);
    strike(id);
    return;
  }
  sustaining.delete(id);
  stopVoice(id, 2.8);
}

export function isSustaining(id: BowlId) {
  return sustaining.has(id);
}

export function setWater(level: number) {
  waterMix = Math.min(1, Math.max(0, level));
  if (!water || !ctx) return;
  water.gain.gain.setTargetAtTime(0.08 + waterMix * 0.34, ctx.currentTime, 0.08);
}

export function holdAudio(paused: boolean) {
  if (!ctx) return;
  if (paused && ctx.state === "running") void ctx.suspend();
  if (!paused && ctx.state === "suspended") void ctx.resume();
}

export function setMaster(level: number) {
  masterLevel = Math.min(1, Math.max(0, level));
  if (!ctx) return;
  if (master) master.gain.setTargetAtTime(masterLevel, ctx.currentTime, 0.04);
  if (bed) bed.gain.setTargetAtTime(masterLevel, ctx.currentTime, 0.04);
}

export function stopBath() {
  inBath = false;
  for (const timer of bathTimers) window.clearTimeout(timer);
  bathTimers = [];
  if (bathPulse !== null) {
    window.clearInterval(bathPulse);
    bathPulse = null;
  }
}

export function startWater() {
  const audio = context();
  const dest = bed;
  if (!dest || water) return;
  if (!waterBuffer) {
    const length = Math.floor(audio.sampleRate * 12);
    waterBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = waterBuffer.getChannelData(0);
    const raw = new Float32Array(length);
    let body = 0;
    let trickle = 0;
    let drop = 0;
    let sinceDrop = audio.sampleRate;
    let peak = 0.0001;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      body = body * 0.992 + white * 0.008;
      trickle = trickle * 0.9 + white * 0.045;
      const t = i / audio.sampleRate;
      const swell = 0.86 + 0.14 * Math.sin(Math.PI * 2 * 0.13 * t);
      sinceDrop += 1;
      if (sinceDrop > audio.sampleRate * 0.7 && Math.random() < 1 / (audio.sampleRate * 0.9)) {
        drop = 0.25;
        sinceDrop = 0;
      }
      drop *= 0.9994;
      const sample = (body * 1.4 + trickle * 0.18) * swell + trickle * drop * 0.35;
      raw[i] = sample;
      peak = Math.max(peak, Math.abs(sample));
    }
    const scale = 0.42 / peak;
    const fade = Math.floor(audio.sampleRate * 0.18);
    for (let i = 0; i < length; i += 1) {
      let edge = 1;
      if (i < fade) edge = Math.sin((i / fade) * (Math.PI / 2));
      else if (i > length - fade) edge = Math.sin(((length - i) / fade) * (Math.PI / 2));
      data[i] = raw[i] * scale * edge;
    }
  }
  const src = audio.createBufferSource();
  src.buffer = waterBuffer;
  src.loop = true;
  const high = audio.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 140;
  const low = audio.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 1400;
  const lfo = audio.createOscillator();
  lfo.frequency.value = 0.12;
  const lfoGain = audio.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain);
  lfoGain.connect(low.frequency);
  const gain = audio.createGain();
  const now = audio.currentTime;
  gain.gain.value = 0.04;
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.linearRampToValueAtTime(0.08 + waterMix * 0.34, now + 1.2);
  src.connect(high);
  high.connect(low);
  low.connect(gain);
  gain.connect(dest);
  src.start(now);
  lfo.start(now);
  water = { src, high, low, gain, lfo };
}

function stopWater(fadeSec: number) {
  if (!water || !ctx) return;
  const node = water;
  water = null;
  const now = ctx.currentTime;
  const end = now + fadeSec;
  const current = Math.max(node.gain.gain.value, FLOOR);
  node.gain.gain.cancelScheduledValues(now);
  node.gain.gain.setValueAtTime(current, now);
  node.gain.gain.exponentialRampToValueAtTime(FLOOR, end);
  window.setTimeout(() => {
    try {
      node.src.stop();
    } catch {
      /* already stopped */
    }
    node.src.disconnect();
    node.high.disconnect();
    node.low.disconnect();
    node.gain.disconnect();
    try {
      node.lfo.stop();
    } catch {
      /* already stopped */
    }
    node.lfo.disconnect();
  }, fadeSec * 1000 + 80);
}

export function startBath(onEnter: (id: BowlId) => void) {
  stopBath();
  inBath = true;
  startWater();
  for (const step of BATH) {
    bathTimers.push(
      window.setTimeout(() => {
        setSustain(step.id, true);
        onEnter(step.id);
      }, step.at),
    );
  }
  bathPulse = window.setInterval(() => {
    const ids = [...sustaining];
    if (!ids.length) return;
    strike(ids[Math.floor(Math.random() * ids.length)]!);
  }, 36000);
}

export function silence() {
  stopBath();
  stopWater(2.2);
  for (const id of BOWLS) {
    sustaining.delete(id.id);
    stopVoice(id.id, 1.8);
  }
}

export function fadeOut(seconds = 6) {
  stopBath();
  stopWater(seconds);
  for (const id of [...sustaining]) sustaining.delete(id);
  for (const id of BOWLS) stopVoice(id.id, seconds);
}

