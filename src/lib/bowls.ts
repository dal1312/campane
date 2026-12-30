export const FUNDAMENTAL_HZ = 432;

/** Moltiplicatore di tonalita: 1 = 432 Hz originale, 0.5 = un'ottava piu grave (tutte le consonanze restano uguali). */
let pitchScale = 1;
export function setPitchScale(scale: number) {
  pitchScale = Math.min(1, Math.max(0.25, scale));
}

type BowlMode = { ratio: number; gain: number; decay: number; beatHz?: number };

export const BOWLS = [
  {
    id: "ultabati",
    name: "Ultabati",
    hz: 144,
    role: "70–220 Hz · molto profonda",
    impact: 0.045,
    modes: [
      { ratio: 1, gain: 0.55, decay: 34, beatHz: 0.38 },
      { ratio: 2.42, gain: 0.105, decay: 19, beatHz: 0.52 },
      { ratio: 4.78, gain: 0.035, decay: 8 },
      { ratio: 7.42, gain: 0.012, decay: 4 },
    ] satisfies BowlMode[],
  },
  {
    id: "jambati",
    name: "Jambati",
    hz: 216,
    role: "80–250 Hz · persistente",
    impact: 0.05,
    modes: [
      { ratio: 1, gain: 0.5, decay: 30, beatHz: 0.48 },
      { ratio: 2.55, gain: 0.15, decay: 18, beatHz: 0.72 },
      { ratio: 4.86, gain: 0.048, decay: 8 },
      { ratio: 7.58, gain: 0.018, decay: 4 },
    ] satisfies BowlMode[],
  },
  {
    id: "lingam",
    name: "Lingam",
    hz: 288,
    role: "100–400 Hz · rilievo centrale",
    impact: 0.055,
    modes: [
      { ratio: 1, gain: 0.48, decay: 22, beatHz: 0.58 },
      { ratio: 3.18, gain: 0.17, decay: 15, beatHz: 0.82 },
      { ratio: 4.92, gain: 0.055, decay: 7 },
      { ratio: 7.72, gain: 0.02, decay: 3.8 },
    ] satisfies BowlMode[],
  },
  {
    id: "thadobati",
    name: "Thadobati",
    hz: FUNDAMENTAL_HZ,
    role: "120–500 Hz · molti parziali",
    impact: 0.065,
    modes: [
      { ratio: 1, gain: 0.43, decay: 24, beatHz: 0.76 },
      { ratio: 2.76, gain: 0.18, decay: 16, beatHz: 1.05 },
      { ratio: 4.82, gain: 0.075, decay: 8 },
      { ratio: 7.5, gain: 0.03, decay: 4.5 },
      { ratio: 10.68, gain: 0.012, decay: 2.8 },
    ] satisfies BowlMode[],
  },
  {
    id: "manipuri",
    name: "Manipuri",
    hz: 540,
    role: "200–800 Hz · brillante",
    impact: 0.075,
    modes: [
      { ratio: 1, gain: 0.42, decay: 11, beatHz: 0.9 },
      { ratio: 2.98, gain: 0.16, decay: 8, beatHz: 1.2 },
      { ratio: 4.96, gain: 0.07, decay: 4.8 },
      { ratio: 7.64, gain: 0.026, decay: 2.8 },
    ] satisfies BowlMode[],
  },
  {
    id: "mani",
    name: "Mani",
    hz: 576,
    role: "spessa · un armonico",
    impact: 0.05,
    modes: [
      { ratio: 1, gain: 0.52, decay: 16, beatHz: 0.65 },
      { ratio: 2.18, gain: 0.12, decay: 11, beatHz: 0.9 },
      { ratio: 4.72, gain: 0.045, decay: 5.8 },
      { ratio: 7.28, gain: 0.015, decay: 3.2 },
    ] satisfies BowlMode[],
  },
  {
    id: "naga",
    name: "Naga",
    hz: 648,
    role: "300–1000 Hz · acuta",
    impact: 0.07,
    modes: [
      { ratio: 1, gain: 0.4, decay: 8, beatHz: 1.05 },
      { ratio: 3.12, gain: 0.17, decay: 6, beatHz: 1.45 },
      { ratio: 4.98, gain: 0.08, decay: 3.8 },
      { ratio: 7.82, gain: 0.032, decay: 2.2 },
      { ratio: 10.8, gain: 0.014, decay: 1.5 },
    ] satisfies BowlMode[],
  },
] as const;

export type BowlId = (typeof BOWLS)[number]["id"];

export const BOWL_BY_ID = Object.fromEntries(BOWLS.map((bowl) => [bowl.id, bowl])) as Record<
  BowlId,
  (typeof BOWLS)[number]
>;

const FLOOR = 0.0001;

type Voice = {
  oscs: OscillatorNode[];
  gains: GainNode[];
  /** Interruttore del colpo: permette di tacitare anche un colpo non ancora iniziato. */
  choke: GainNode;
  startsAt: number;
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bed: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
export type AmbientKind = "nessuno" | "acqua" | "ruscello" | "pioggia" | "onde" | "vento";
export const AMBIENTS: { id: AmbientKind; label: string }[] = [
  { id: "nessuno", label: "Nessuno" },
  { id: "acqua", label: "Acqua" },
  { id: "ruscello", label: "Ruscello" },
  { id: "pioggia", label: "Pioggia" },
  { id: "onde", label: "Onde" },
  { id: "vento", label: "Vento" },
];
/** hp/lp: filtri; lfo: oscillazione lenta del filtro; scale: volume relativo */
const AMBIENT_TUNING: Record<Exclude<AmbientKind, "nessuno">, { hp: number; lp: number; lfo: number; depth: number; scale: number; seconds: number }> = {
  acqua: { hp: 140, lp: 1400, lfo: 0.12, depth: 160, scale: 1, seconds: 12 },
  ruscello: { hp: 180, lp: 5200, lfo: 0.15, depth: 500, scale: 0.9, seconds: 12 },
  pioggia: { hp: 350, lp: 10500, lfo: 0.05, depth: 900, scale: 0.8, seconds: 12 },
  onde: { hp: 45, lp: 6500, lfo: 0.06, depth: 600, scale: 1.0, seconds: 18 },
  vento: { hp: 120, lp: 950, lfo: 0.09, depth: 320, scale: 0.9, seconds: 14 },
};
let ambientKind: AmbientKind = "acqua";
const ambientBuffers: Partial<Record<AmbientKind, AudioBuffer>> = {};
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
  scale: number;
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

/** Risposta all'impulso sintetica: coda di rumore che decade, resa più scura nel tempo. */
function makeImpulse(audio: AudioContext, seconds: number) {
  const length = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(2, length, audio.sampleRate);
  const preDelay = Math.floor(audio.sampleRate * 0.02);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = preDelay; i < length; i += 1) {
      const t = (i - preDelay) / (length - preDelay);
      smooth = smooth * 0.62 + (Math.random() * 2 - 1) * 0.38;
      data[i] = smooth * Math.pow(1 - t, 3.2);
    }
  }
  return buffer;
}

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
    const room = ctx.createConvolver();
    room.buffer = makeImpulse(ctx, 3.4);
    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.16;
    master.connect(comp);
    master.connect(room);
    room.connect(roomGain);
    roomGain.connect(comp);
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

function releaseVoice(voice: Voice, delayMs: number) {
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
    voice.choke.disconnect();
  }, delayMs);
}

function stopVoice(id: BowlId, fadeSec: number, at?: number) {
  const voice = voices.get(id);
  const audio = ctx;
  if (!voice || !audio) return;
  voices.delete(id);
  const now = audio.currentTime;
  if (at !== undefined && at > now + 0.005) {
    // Il nuovo colpo parte nel futuro: il vecchio suona fino a quel momento, poi si chiude.
    voice.choke.gain.setTargetAtTime(0, at, 0.012);
    releaseVoice(voice, (at - now) * 1000 + 300);
    return;
  }
  if (voice.startsAt > now) voice.choke.gain.value = 0;
  const end = now + fadeSec;
  for (const gain of voice.gains) {
    const current = Math.max(gain.gain.value, FLOOR);
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(current, now);
    gain.gain.exponentialRampToValueAtTime(FLOOR, end);
  }
  releaseVoice(voice, fadeSec * 1000 + 80);
}

/** `delaySec`: tra quanti secondi suona, sul clock audio (preciso anche a pagina in background). */
/** spot = angolo del colpo sul bordo (radianti): cambia timbro, intonazione minima e posizione stereo. */
export function strike(id: BowlId, velocity = 1, delaySec = 0, spot = 0.5) {
  const audio = context();
  const output = master;
  if (!output) return;
  if (audio.state !== "running") void audio.resume();
  const bowl = BOWL_BY_ID[id];
  const now = audio.currentTime + Math.max(0, delaySec);
  stopVoice(id, 0.05, delaySec > 0 ? now : undefined);
  const dest = audio.createGain();
  const pan = audio.createStereoPanner();
  pan.pan.value = Math.cos(spot) * 0.4;
  const warm = audio.createBiquadFilter();
  warm.type = "lowpass";
  warm.Q.value = 0.5;
  const bright = 0.5 + 0.5 * Math.cos(spot - 0.9);
  // filtro caldo: toglie la parte stridula dei parziali alti, piu aperto se si colpisce vicino al bordo
  warm.frequency.value = Math.min(1800, Math.max(500, bowl.hz * pitchScale * (2.4 + 1.2 * bright)));
  dest.connect(warm);
  warm.connect(pan);
  pan.connect(output);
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
  tick.frequency.value = Math.min(900, Math.max(120, bowl.hz * pitchScale * (0.9 + 0.7 * bright)));
  const tickGain = audio.createGain();
  const bed = inBath ? 0.32 : 1;
  tickGain.gain.setValueAtTime(bowl.impact * 0.6 * bed, now);
  tickGain.gain.exponentialRampToValueAtTime(FLOOR, now + 0.075);
  noise.connect(tick);
  tick.connect(tickGain);
  tickGain.connect(dest);
  noise.start(now);
  noise.stop(now + 0.14);

  for (const [index, mode] of bowl.modes.entries()) {
    // anche i parziali alti si sdoppiano un poco: il battimento lento e il segno delle campane vere
    const splitHz = mode.beatHz ?? 0;
    const tones =
      splitHz > 0
        ? [
            { offset: 0, share: 0.7 },
            { offset: splitHz, share: 0.3 },
          ]
        : [{ offset: 0, share: 1 }];
    for (const tone of tones) {
      const osc = audio.createOscillator();
      osc.type = "sine";
      osc.frequency.value = bowl.hz * pitchScale * mode.ratio + tone.offset;
      osc.detune.value = Math.sin(spot) * 4 * (index + 1) + (Math.random() - 0.5) * 3;
      const gain = audio.createGain();
      const level =
        mode.gain * (index >= 2 ? 0.35 : index === 1 ? 0.7 : 1) * tone.share * bed * Math.min(1, Math.max(0.05, velocity)) * (index === 0 ? 1 : 0.4 + 0.5 * bright);
      gain.gain.setValueAtTime(FLOOR, now);
      gain.gain.exponentialRampToValueAtTime(level, now + (index === 0 ? 0.035 : index === 1 ? 0.06 : 0.09));
      if (hold && index === 0) {
        gain.gain.exponentialRampToValueAtTime(Math.max(level * 0.72, FLOOR), now + 3.2);
      } else {
        gain.gain.exponentialRampToValueAtTime(FLOOR, now + mode.decay * (index === 0 ? 0.6 : index === 1 ? 0.4 : 0.25));
      }
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      if (!(hold && index === 0)) osc.stop(now + mode.decay * (index === 0 ? 0.6 : index === 1 ? 0.4 : 0.25) + 0.2);
      oscs.push(osc);
      gains.push(gain);
    }
  }
  // Gli altoparlanti dei telefoni non riproducono sotto ~300 Hz: la nota base sparirebbe e resterebbero solo
  // i parziali acuti (suono sottile). Si aggiunge la stessa nota all'ottava superiore, piano: la consonanza non cambia.
  const base = bowl.hz * pitchScale;
  if (base < 300) {
    let up = base;
    while (up < 300) up *= 2;
    const body = audio.createOscillator();
    body.type = "sine";
    body.frequency.value = up;
    const bodyGain = audio.createGain();
    const first = bowl.modes[0];
    const bodyLevel = first.gain * 0.5 * bed * Math.min(1, Math.max(0.05, velocity));
    const bodyEnd = first.decay * 0.6;
    bodyGain.gain.setValueAtTime(FLOOR, now);
    bodyGain.gain.exponentialRampToValueAtTime(bodyLevel, now + 0.04);
    if (hold) bodyGain.gain.exponentialRampToValueAtTime(Math.max(bodyLevel * 0.72, FLOOR), now + 3.2);
    else bodyGain.gain.exponentialRampToValueAtTime(FLOOR, now + bodyEnd);
    body.connect(bodyGain);
    bodyGain.connect(dest);
    body.start(now);
    if (!hold) body.stop(now + bodyEnd + 0.2);
    oscs.push(body);
    gains.push(bodyGain);
  }
  voices.set(id, { oscs, gains, choke: dest, startsAt: now });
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
  water.gain.gain.setTargetAtTime((0.08 + waterMix * 0.34) * water.scale, ctx.currentTime, 0.08);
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

/** Sintetizza un canale dell'ambiente. Ogni canale usa numeri casuali propri, così il suono è largo e non "dentro la testa". */
function renderAmbientChannel(kind: Exclude<AmbientKind, "nessuno">, rate: number, length: number, channel: number): Float32Array {
  const raw = new Float32Array(length);
  const seconds = length / rate;
  // frequenze lente con un numero intero di cicli nel buffer: l'inizio e la fine combaciano e il giro non si sente
  const cyc = (f: number) => Math.max(1, Math.round(f * seconds)) / seconds;
  const phase = () => Math.random() * Math.PI * 2;
  if (kind === "acqua") {
    let body = 0;
    let trickle = 0;
    let drop = 0;
    let sinceDrop = rate;
    const lfo = cyc(0.13);
    const ph = phase();
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      body = body * 0.992 + white * 0.008;
      trickle = trickle * 0.9 + white * 0.045;
      const t = i / rate;
      const swell = 0.86 + 0.14 * Math.sin(Math.PI * 2 * lfo * t + ph);
      sinceDrop += 1;
      if (sinceDrop > rate * 0.7 && Math.random() < 1 / (rate * 0.9)) {
        drop = 0.25;
        sinceDrop = 0;
      }
      drop *= 0.9994;
      raw[i] = (body * 1.4 + trickle * 0.18) * swell + trickle * drop * 0.35;
    }
  } else if (kind === "ruscello") {
    // mormorio continuo con onde lente irregolari + bollicine morbide di varie altezze
    let body = 0;
    let mid = 0;
    const freqs = [cyc(0.37), cyc(0.83), cyc(1.9)];
    const phases = [phase(), phase(), phase()];
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      body = body * 0.7 + white * 0.3;
      mid = mid * 0.96 + white * 0.04;
      const t = i / rate;
      const flow =
        0.7 +
        0.15 * Math.sin(2 * Math.PI * freqs[0]! * t + phases[0]!) +
        0.1 * Math.sin(2 * Math.PI * freqs[1]! * t + phases[1]!) +
        0.05 * Math.sin(2 * Math.PI * freqs[2]! * t + phases[2]!);
      raw[i] = (body * 0.25 + mid * 1.6) * flow;
    }
    // borbottio: tante bollicine che salgono d'altezza in fretta (il suono tipico dell'acqua che scorre)
    const bubbles = Math.floor(seconds * 85);
    for (let n = 0; n < bubbles; n += 1) {
      const at = Math.floor(Math.random() * length);
      const f0 = 220 + Math.pow(Math.random(), 1.6) * 2600;
      const rise = 6 + Math.random() * 22;
      const dur = Math.floor(rate * (0.02 + Math.random() * 0.07));
      const amp = (0.012 + Math.pow(Math.random(), 2.2) * 0.1) * (1 - Math.min(0.6, f0 / 5000));
      let ph = Math.random() * Math.PI * 2;
      for (let k = 0; k < dur; k += 1) {
        const t = k / rate;
        const u = k / dur;
        const env = Math.min(1, u * 9) * Math.exp(-u * 3.2);
        ph += (2 * Math.PI * f0 * (1 + rise * t)) / rate;
        raw[(at + k) % length] += Math.sin(ph) * env * amp;
      }
    }
    // piccoli schizzi: rumore chiaro molto breve
    const splashes = Math.floor(seconds * 4);
    for (let n = 0; n < splashes; n += 1) {
      const at = Math.floor(Math.random() * length);
      const dur = Math.floor(rate * (0.025 + Math.random() * 0.04));
      const color = 0.25 + Math.random() * 0.5;
      const amp = 0.03 + Math.random() * 0.07;
      let lp = 0;
      for (let k = 0; k < dur; k += 1) {
        lp += color * ((Math.random() * 2 - 1) - lp);
        raw[(at + k) % length] += lp * Math.sin((Math.PI * k) / dur) * amp;
      }
    }
  } else if (kind === "pioggia") {
    // letto di pioggia (roscio alto + corpo del tetto) che respira piano, più tre tipi di gocce
    let hiss = 0;
    let roof = 0;
    const f1 = cyc(0.07);
    const f2 = cyc(0.19);
    const p1 = phase();
    const p2 = phase();
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      hiss = hiss * 0.5 + white * 0.5;
      roof = roof * 0.97 + white * 0.03;
      const t = i / rate;
      const breath = 1 + 0.22 * Math.sin(2 * Math.PI * f1 * t + p1) + 0.12 * Math.sin(2 * Math.PI * f2 * t + p2);
      raw[i] = (hiss * 0.42 + roof * 2.4) * breath;
    }
    const drops = Math.floor(seconds * 190);
    for (let n = 0; n < drops; n += 1) {
      const at = Math.floor(Math.random() * length);
      const amp = 0.12 + Math.pow(Math.random(), 3) * 1.5;
      const kind3 = Math.random();
      if (kind3 < 0.68) {
        // colpetto su una superficie dura: breve rumore, di timbro più o meno scuro
        const dur = Math.floor(rate * (0.008 + Math.random() * 0.012));
        const tau = rate * (0.0015 + Math.random() * 0.0025);
        const color = 0.15 + Math.random() * 0.7;
        let lp = 0;
        for (let k = 0; k < dur; k += 1) {
          lp += color * ((Math.random() * 2 - 1) - lp);
          raw[(at + k) % length] += lp * Math.exp(-k / tau) * amp * 1.6;
        }
      } else if (kind3 < 0.94) {
        // goccia che suona: sinusoide acuta che si spegne subito
        const f = 1800 + Math.random() * 3600;
        const dur = Math.floor(rate * 0.03);
        const tau = rate * (0.005 + Math.random() * 0.006);
        for (let k = 0; k < dur; k += 1) {
          raw[(at + k) % length] += Math.sin((2 * Math.PI * f * k) / rate) * Math.exp(-k / tau) * amp * 0.45;
        }
      } else {
        // goccia grossa in una pozza: "plop" più basso con un piccolo salto verso l'alto
        const f0 = 320 + Math.random() * 600;
        const dur = Math.floor(rate * 0.09);
        const tau = rate * 0.02;
        let ph = 0;
        for (let k = 0; k < dur; k += 1) {
          ph += (2 * Math.PI * f0 * (1 + 0.5 * (k / dur))) / rate;
          raw[(at + k) % length] += Math.sin(ph) * Math.exp(-k / tau) * amp * 0.5;
        }
      }
    }
  } else if (kind === "onde") {
    // onde di durata e forza diverse: si gonfiano, si frangono con rumore chiaro, poi la schiuma
    // si ritira scurendosi e frizzando, e c'è un attimo di quiete prima della successiva
    const starts = [0.5, 6.3, 12.2].map((t) => (t + channel * 0.35 + (Math.random() - 0.5) * 0.5) % seconds);
    const lengths = [5.8, 5.9, 6.1];
    const forces = [0, 1, 2].map(() => 0.72 + Math.random() * 0.28);
    const env = new Float32Array(length);
    for (let i = 0; i < length; i += 1) {
      const t = i / rate;
      let e = 0;
      for (let w = 0; w < 3; w += 1) {
        const u = (((t - starts[w]!) % seconds + seconds) % seconds) / lengths[w]!;
        if (u >= 1) continue;
        const swell = u < 0.3 ? Math.pow(Math.sin((u / 0.3) * (Math.PI / 2)), 1.8) : Math.exp(-(u - 0.3) * 4.2);
        e += swell * forces[w]!;
      }
      env[i] = e;
    }
    let body = 0;
    let rumble = 0;
    let fizz = 0;
    for (let i = 0; i < length; i += 1) {
      const e = Math.min(1.2, env[i]!);
      const white = Math.random() * 2 - 1;
      // timbro che segue la forza: chiaro quando l'onda si frange, scuro quando si ritira
      const cutoff = 500 + 4200 * Math.pow(e, 1.3);
      body += (1 - Math.exp((-2 * Math.PI * cutoff) / rate)) * (white - body);
      rumble = (rumble + white * 0.02) * 0.998;
      // piccole bollicine di schiuma, più fitte dove c'è più acqua
      if (Math.random() < 0.0035 * e * e) fizz += (Math.random() - 0.5) * 0.8;
      fizz *= 0.9;
      raw[i] = body * (0.05 + 1.8 * e) + rumble * (1.5 + 4 * e) + fizz * 0.5;
    }
  } else {
    // vento: soffio rosa, rombo basso e un fischio leggero che cambia altezza con le raffiche
    let pink = 0;
    let low = 0;
    let y1 = 0;
    let y2 = 0;
    const slow = cyc(1 / 7);
    const quick = cyc(1 / 3.1);
    const ph = phase();
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      pink = pink * 0.96 + white * 0.04;
      low = low * 0.9995 + white * 0.0005;
      const t = i / rate;
      const gust = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * slow * t + 0.8 * Math.sin(2 * Math.PI * quick * t) + ph), 1.6);
      const centre = 520 + 380 * gust;
      const r = 0.9985;
      const y = 2 * r * Math.cos((2 * Math.PI * centre) / rate) * y1 - r * r * y2 + white * (1 - r) * 0.5;
      y2 = y1;
      y1 = y;
      raw[i] = (pink * 1.6 + low * 8) * gust + y * 4.5 * gust * gust;
    }
  }
  return raw;
}

/** Filtra nella banda dell'ambiente, in modo circolare (nessuno stacco quando il suono ricomincia). */
function bandLimit(raw: Float32Array, rate: number, hp: number, lp: number): Float32Array {
  const length = raw.length;
  const tmp = new Float32Array(length * 2);
  tmp.set(raw, 0);
  tmp.set(raw, length);
  const hpA = Math.exp((-2 * Math.PI * hp) / rate);
  const lpB = 1 - Math.exp((-2 * Math.PI * lp) / rate);
  for (let pass = 0; pass < 2; pass += 1) {
    let y = 0;
    let xPrev = 0;
    for (let i = 0; i < tmp.length; i += 1) {
      const x = tmp[i]!;
      y = hpA * (y + x - xPrev);
      xPrev = x;
      tmp[i] = y;
    }
    let l = 0;
    for (let i = 0; i < tmp.length; i += 1) {
      l += lpB * (tmp[i]! - l);
      tmp[i] = l;
    }
  }
  return tmp.slice(length);
}

/** Costruisce 12-18 secondi di ambiente stereo che si ripetono senza stacchi. */
function buildAmbient(audio: AudioContext, kind: Exclude<AmbientKind, "nessuno">): AudioBuffer {
  const cached = ambientBuffers[kind];
  if (cached) return cached;
  const rate = audio.sampleRate;
  const tune = AMBIENT_TUNING[kind];
  const length = Math.floor(rate * tune.seconds);
  const buffer = audio.createBuffer(2, length, rate);
  const channels = [0, 1].map((channel) => bandLimit(renderAmbientChannel(kind, rate, length, channel), rate, tune.hp, tune.lp));
  // normalizzo sul volume vero (RMS) di entrambi i canali: i suoni con energia fuori banda non restano muti
  let energy = 0;
  for (const data of channels) for (let i = 0; i < length; i += 1) energy += data[i]! * data[i]!;
  const rms = Math.sqrt(energy / (length * 2)) || 0.0001;
  const gainTo = 0.14 / rms;
  channels.forEach((data, c) => {
    const out = buffer.getChannelData(c);
    for (let i = 0; i < length; i += 1) out[i] = Math.tanh(data[i]! * gainTo) * 0.9;
  });
  ambientBuffers[kind] = buffer;
  return buffer;
}

export function startWater() {
  if (ambientKind === "nessuno") return;
  const audio = context();
  const dest = bed;
  if (!dest || water) return;
  const tuning = AMBIENT_TUNING[ambientKind];
  const src = audio.createBufferSource();
  src.buffer = buildAmbient(audio, ambientKind);
  src.loop = true;
  const high = audio.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = tuning.hp;
  const low = audio.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = tuning.lp;
  const lfo = audio.createOscillator();
  lfo.frequency.value = tuning.lfo;
  const lfoGain = audio.createGain();
  lfoGain.gain.value = tuning.depth;
  lfo.connect(lfoGain);
  lfoGain.connect(low.frequency);
  const gain = audio.createGain();
  const now = audio.currentTime;
  gain.gain.value = 0.04;
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.linearRampToValueAtTime((0.08 + waterMix * 0.34) * tuning.scale, now + 1.2);
  src.connect(high);
  high.connect(low);
  low.connect(gain);
  gain.connect(dest);
  src.start(now);
  lfo.start(now);
  water = { src, high, low, gain, lfo, scale: tuning.scale };
}

/** Cambia l'ambiente: se sta già suonando, passa al nuovo con una breve dissolvenza. */
export function setAmbient(kind: AmbientKind) {
  const was = water !== null;
  ambientKind = kind;
  if (was) stopWater(1.2);
  if (kind !== "nessuno" && was) startWater();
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
  window.setTimeout(
    () => {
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
    },
    fadeSec * 1000 + 80,
  );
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

type Rub = { id: BowlId; out: GainNode; pan: StereoPannerNode; partials: GainNode[]; oscs: OscillatorNode[]; noise: AudioBufferSourceNode; noiseGain: GainNode; band: BiquadFilterNode };
let rub: Rub | null = null;
/** Quanto la campana è "entrata in risonanza": sale con i giri ben fatti, scende se si sbaglia. */
let rubSinging = false;
let ringTail: GainNode | null = null;
let rubEnergy = 0;
let rubLastAt = 0;

/** Inizia a sfregare il bordo: un suono continuo che cresce piano. */
export function startRub(id: BowlId) {
  const audio = context();
  const output = master;
  if (!output) return;
  if (audio.state !== "running") void audio.resume();
  stopRub(0.2, false);
  rubEnergy = 0;
  rubSinging = false;
  rubLastAt = performance.now();
  const bowl = BOWL_BY_ID[id];
  const now = audio.currentTime;
  const out = audio.createGain();
  out.gain.value = 0;
  const pan = audio.createStereoPanner();
  out.connect(pan);
  pan.connect(output);
  const partials: GainNode[] = [];
  const oscs: OscillatorNode[] = [];
  for (const [index, mode] of bowl.modes.slice(0, 3).entries()) {
    const g = audio.createGain();
    g.gain.value = index === 0 ? 1 : 0.1;
    g.connect(out);
    partials.push(g);
    const tones = mode.beatHz && index === 0 ? [0, mode.beatHz] : [0];
    for (const offset of tones) {
      const osc = audio.createOscillator();
      osc.type = "sine";
      osc.frequency.value = bowl.hz * pitchScale * mode.ratio + offset;
      osc.connect(g);
      osc.start(now);
      oscs.push(osc);
    }
  }
  // attrito: rumore stretto attorno alla fondamentale, appena percepibile
  if (!noiseBuffer) {
    const length = Math.floor(audio.sampleRate * 0.14);
    noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const noise = audio.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const band = audio.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = bowl.hz * pitchScale * 2;
  band.Q.value = 8;
  const noiseGain = audio.createGain();
  noiseGain.gain.value = 0;
  noise.connect(band);
  band.connect(noiseGain);
  noiseGain.connect(out);
  noise.start(now);
  rub = { id, out, pan, partials, oscs, noise, noiseGain, band };
}

/**
 * speed: velocità angolare del batacchio (rad/s), angle: punto del bordo, pressure: 0-1.
 * Come sulla campana vera: lenti e leggeri il suono cresce pulito; troppo veloci o troppo premuti diventa stridulo e cala.
 */
export function updateRub(speed: number, angle: number, pressure = 0.5) {
  if (!rub || !master) return;
  const audio = context();
  const now = audio.currentTime;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const tooFast = clamp((speed - 6) / 4);
  const tooHard = clamp((pressure - 0.7) / 0.3);
  const screech = Math.min(1, tooFast + tooHard);
  const drive = clamp(speed / 1.0) * (1 - 0.65 * tooFast);
  const grip = 0.55 + 0.45 * clamp(pressure / 0.45); // troppo leggero: il suono si regge male
  const nowMs = performance.now();
  const dt = Math.min(0.1, (nowMs - rubLastAt) / 1000);
  rubLastAt = nowMs;
  const clean = drive > 0.45 && screech < 0.3;
  rubEnergy = clamp(rubEnergy + dt * (clean ? 0.2 : -0.35));
  if (clean && rubEnergy >= 0.97) rubSinging = true;
  const bloom = rubSinging && screech < 0.3 ? 1 : 0;
  const amp = drive * grip * (1 - 0.35 * tooHard) * (0.3 + 0.7 * rubEnergy);
  const bright = 0.5 + 0.5 * Math.cos(angle - 0.9);
  const bed = inBath ? 0.4 : 1;
  rub.out.gain.setTargetAtTime(Math.pow(amp, 0.8) * 0.42 * bed, now, amp > 0.05 ? 0.5 : 0.9);
  rub.partials[0]?.gain.setTargetAtTime(1 - 0.25 * screech, now, 0.1);
  rub.partials[1]?.gain.setTargetAtTime(0.06 + 0.45 * amp * bright + 0.7 * screech + 0.5 * bloom, now, bloom ? 1.2 : 0.2);
  rub.partials[2]?.gain.setTargetAtTime(0.02 + 0.25 * amp * amp * bright + 0.8 * screech + 0.16 * bloom, now, bloom ? 1.6 : 0.2);
  rub.noiseGain.gain.setTargetAtTime(amp * 0.012 + screech * 0.06, now, 0.15);
  rub.band.frequency.setTargetAtTime(BOWL_BY_ID[rub.id].hz * pitchScale * (2 + 3 * screech), now, 0.2);
  rub.pan.pan.setTargetAtTime(Math.cos(angle) * 0.4, now, 0.15);
}

export function stopRub(fadeSec = 1.4, ring = true) {
  if (!rub) return;
  const audio = context();
  const now = audio.currentTime;
  const current = rub;
  rub = null;
  // se la seconda nota è entrata, smettendo di sfregare le due note restano a vibrare e si spengono piano
  if (ring && rubSinging) {
    fadeSec = Math.max(fadeSec, 6);
    ringTail = current.out;
  }
  rubSinging = false;
  current.out.gain.cancelScheduledValues(now);
  current.out.gain.setTargetAtTime(0, now, fadeSec / 3);
  const end = now + fadeSec + 0.5;
  for (const osc of current.oscs) osc.stop(end);
  current.noise.stop(end);
}

/** Smorza la campana posando la mano: il suono si spegne in pochi decimi di secondo. */
export function damp(id: BowlId) {
  if (ringTail) {
    ringTail.gain.cancelScheduledValues(context().currentTime);
    ringTail.gain.setTargetAtTime(0, context().currentTime, 0.12);
    ringTail = null;
  }
  sustaining.delete(id);
  stopVoice(id, 0.35);
}

export function silence() {
  if (ringTail) {
    ringTail.gain.cancelScheduledValues(context().currentTime);
    ringTail.gain.setTargetAtTime(0, context().currentTime, 0.2);
    ringTail = null;
  }
  stopRub(0.6, false);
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
