import { asset } from "./asset.ts";
export const FUNDAMENTAL_HZ = 432;

/** Moltiplicatore di tonalita: 1 = 432 Hz originale, 0.5 = un'ottava piu grave (tutte le consonanze restano uguali). */
let pitchScale = 1;
export function setPitchScale(scale: number) {
  // 0 = tono "Sette note"
  pitchScale = scale === 0 ? 0 : Math.min(1, Math.max(0.25, scale));
}

/** Set di sette campane (Do#-Si), dal grave all'acuto nello stesso ordine delle nostre. */
const SEVEN_NOTES = { ultabati: 275, jambati: 307, lingam: 335, naga: 365, thadobati: 385, manipuri: 410, mani: 495 } as const;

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
      { ratio: 2.5, gain: 0.17, decay: 15, beatHz: 0.82 },
      { ratio: 3.9, gain: 0.04, decay: 7 },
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
    hz: 360,
    role: "200–800 Hz · chiara, non acuta",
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

export function bowlFrequency(bowl: (typeof BOWLS)[number], scale: number) {
  if (scale === 0) return SEVEN_NOTES[bowl.id];
  if (bowl.id === "naga" && scale === 0.5) return 324;
  // Lingam: nella registrazione di riferimento le note di base stanno tra 240 e 330 Hz (nessuna sotto i 230):
  // a 144 Hz suonava cupa e di legno. A "Grave" sale a 240 Hz, nelle altre tonalità gravi resta più alta di prima.
  // Ultabati: a 72 Hz non si sente quasi, solo un rombo cupo; nelle tonalità gravi non scende sotto i 150 Hz.
  // Nei toni gravi Lingam e Ultabati si accordano su note consonanti con le altre campane dei brani
  // (verificato sulle coppie suonate insieme o a meno di 1,8 s): a Grave Lingam 288 e Ultabati 216, a Profondo Lingam 302,4 e Ultabati 181,44.
  if (scale === 0.5) {
    if (bowl.id === "lingam") return 288;
    if (bowl.id === "ultabati") return 216;
  }
  if (scale === 0.42) {
    if (bowl.id === "lingam") return 302.4;
    if (bowl.id === "ultabati") return 181.44;
  }
  // Telefono: Jambati a 151 Hz si perde negli altoparlanti piccoli; a 201,6 Hz sta in quinta con Thadobati (302,4) e in terza con Lingam (252).
  if (scale === 0.7 && bowl.id === "jambati") return 201.6;
  // Telefono: Naga a 252 Hz coinciderebbe con la Lingam (252). A 336 Hz sta in sesta con Jambati (201,6) e in quarta con Lingam (252).
  if (scale === 0.7 && bowl.id === "naga") return 336;
  if (bowl.id === "ultabati" && scale < 1) return Math.max(bowl.hz * scale, 150);
  if (bowl.id === "lingam" && scale < 1) return bowl.hz * scale * (scale <= 0.5 ? 5 / 3 : 1.25);
  return bowl.hz * scale;
}

// Colpo "feltro morbido": attacco breve, coda lunga, pochi parziali con battimento.
const SOFT_STRIKE: BowlMode[] = [
  { ratio: 1, gain: 0.5, decay: 20, beatHz: 0.6 },
  { ratio: 2.96, gain: 0.07, decay: 12, beatHz: 0.9 },
  { ratio: 5.02, gain: 0.1, decay: 4, beatHz: 1.3 },
];
export const STRIKE_SECONDS = 20;

/** Battente: durata dell'attacco, peso dei parziali acuti, rumore del contatto. */
export type MalletKind = "legno" | "feltro" | "morbido";
const MALLETS: Record<MalletKind, { attack: number; bright: number; tick: number }> = {
  legno: { attack: 0.005, bright: 1.9, tick: 0.34 },
  feltro: { attack: 0.018, bright: 1, tick: 0.18 },
  morbido: { attack: 0.06, bright: 0.4, tick: 0.05 },
};
let malletKind: MalletKind = "feltro";
export function setMalletKind(kind: MalletKind) {
  malletKind = kind;
}

/** Punto toccato: pesi dei tre parziali. */
const PART_TONE = { bordo: [1, 1, 1.8], pancia: [1, 1, 1], fondo: [0.9, 0.6, 0.25] } as const;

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
let rubNoiseBuffer: AudioBuffer | null = null;
export type AmbientKind = "nessuno" | "acqua" | "ruscello" | "pioggia" | "onde" | "vento" | "uccelli";
export const AMBIENTS: { id: AmbientKind; label: string }[] = [
  { id: "nessuno", label: "Nessuno" },
  { id: "acqua", label: "Acqua" },
  { id: "ruscello", label: "Ruscello" },
  { id: "pioggia", label: "Pioggia" },
  { id: "onde", label: "Onde" },
  { id: "vento", label: "Vento" },
  { id: "uccelli", label: "Uccelli" },
];
let ambientKind: AmbientKind = "acqua";
const ambientBuffers: Partial<Record<AmbientKind, AudioBuffer>> = {};
const ambientLoading = new Set<AmbientKind>();
let ambientWanted = false;
const voices = new Map<BowlId, Voice>();

const meters = new Map<BowlId, { node: AnalyserNode; data: Float32Array<ArrayBuffer> }>();

/** Intensità (0-1) del suono di UNA campana in questo istante: muove l'acqua di quella campana, finché risuona. */
export function bowlLevel(id: BowlId) {
  const entry = meters.get(id);
  if (!entry) return 0;
  entry.node.getFloatTimeDomainData(entry.data);
  let sum = 0;
  for (const value of entry.data) sum += value * value;
  return Math.min(1, Math.sqrt(sum / entry.data.length) / 0.12);
}
const sustaining = new Set<BowlId>();
let masterLevel = 0.72;
let waterMix = 0.62;
let inBath = false;
let bathTimers: number[] = [];
let bathPulse: number | null = null;
let water: {
  src: AudioBufferSourceNode;
  gain: GainNode;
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
    // iPhone: senza questo il tasto laterale del silenzioso e il volume delle suonerie zittiscono le campane
    try {
      const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "playback";
    } catch {
      /* non supportato */
    }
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
    feedback.gain.value = 0.15;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 1800;
    const room = ctx.createConvolver();
    // telefono: coda del riverbero più corta, meno calcolo e niente gracchiare
    room.buffer = makeImpulse(ctx, window.matchMedia?.("(pointer: coarse)").matches ? 1.9 : 3.4);
    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.16;
    // Altoparlanti piccoli: le campane salgono di circa 4 dB. Il limitatore e morbido (ginocchio largo, rapporto basso) per non distorcere i suoni lunghi.
    const phone = window.matchMedia?.("(pointer: coarse)").matches;
    const boost = ctx.createGain();
    boost.gain.value = phone ? 1.6 : 1;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -8;
    limit.knee.value = 10;
    limit.ratio.value = 6;
    limit.attack.value = 0.01;
    limit.release.value = 0.3;
    master.connect(comp);
    master.connect(room);
    room.connect(roomGain);
    roomGain.connect(comp);
    // Eco breve: sommato al suono diretto forma un filtro a pettine che spegne le note cadute tra i suoi minimi (es. 202 Hz).
    // Con invio basso e poca retroazione l'effetto resta sotto 3 dB su tutte le note.
    const echoSend = ctx.createGain();
    echoSend.gain.value = 0.3;
    master.connect(echoSend);
    echoSend.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(comp);
    comp.connect(boost);
    boost.connect(limit);
    limit.connect(ctx.destination);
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
export function strike(id: BowlId, velocity = 1, delaySec = 0, spot = 0.5, part: keyof typeof PART_TONE = "pancia") {
  const audio = context();
  const output = master;
  if (!output) return;
  if (audio.state !== "running") void audio.resume();
  const bowl = BOWL_BY_ID[id];
  const now = audio.currentTime + Math.max(0, delaySec);
  stopVoice(id, 0.05, delaySec > 0 ? now : undefined);
  const dest = audio.createGain();
  // Se un'altra campana sta ancora vibrando, il nuovo colpo entra più leggero e non la copre.
  const ringing = [...voices.values()].some((voice) => now - voice.startsAt < 8);
  dest.gain.setValueAtTime(ringing ? 0.36 : 0.6, now);
  const pan = audio.createStereoPanner();
  pan.pan.value = Math.cos(spot) * 0.4;
  dest.connect(pan);
  pan.connect(output);
  const node = audio.createAnalyser();
  node.fftSize = 1024;
  pan.connect(node);
  meters.set(id, { node, data: new Float32Array(node.fftSize) });
  const bright = 0.5 + 0.5 * Math.cos(spot - 0.9);
  const hold = sustaining.has(id);
  const oscs: OscillatorNode[] = [];
  const gains: GainNode[] = [];

  if (!noiseBuffer) {
    const length = Math.floor(audio.sampleRate * 0.09);
    noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const noise = audio.createBufferSource();
  noise.buffer = noiseBuffer;
  const tick = audio.createBiquadFilter();
  tick.type = "lowpass";
  const fundamental = bowlFrequency(bowl, pitchScale);
  tick.frequency.value = fundamental * 2;
  const tickGain = audio.createGain();
  const bed = inBath ? 0.32 : 1;
  const strength = Math.min(1, Math.max(0.05, velocity));
  tickGain.gain.value = MALLETS[malletKind].tick * strength ** 2 * bed;
  noise.connect(tick);
  tick.connect(tickGain);
  tickGain.connect(dest);
  noise.start(now);
  noise.stop(now + 0.09);

  for (const [index, mode] of (bowl.id === "lingam" ? bowl.modes.slice(0, 3) : SOFT_STRIKE).entries()) {
    const tones = [
      { offset: 0, share: 0.6 },
      { offset: mode.beatHz ?? 0, share: 0.4 },
    ];
    for (const tone of tones) {
      const osc = audio.createOscillator();
      osc.type = "sine";
      osc.frequency.value = fundamental * mode.ratio + tone.offset;
      osc.detune.value = Math.sin(spot) * 4 * (index + 1);
      const gain = audio.createGain();
      // colpo piano: meno volume, molto meno parziali acuti e attacco più lento; colpo forte: pieno e luminoso
      const dynamics = index === 0 ? strength ** 1.4 : strength ** 2.4;
      const attack = MALLETS[malletKind].attack * (1 + 1.4 * (1 - strength));
      const level =
        mode.gain * PART_TONE[part][index]! * (index === 0 ? 1 : MALLETS[malletKind].bright) * tone.share * bed * dynamics * (index === 0 ? 1 : 0.45 + 0.65 * bright);
      const sustained = hold && index === 0;
      gain.gain.setValueAtTime(FLOOR, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(level, FLOOR), now + attack);
      gain.gain.exponentialRampToValueAtTime(
        sustained ? Math.max(level * 0.72, FLOOR) : FLOOR,
        now + (sustained ? 3.2 : mode.decay),
      );
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      if (!sustained) osc.stop(now + mode.decay + 0.2);
      oscs.push(osc);
      gains.push(gain);
    }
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
  water.gain.gain.setTargetAtTime(ambientGain(), ctx.currentTime, 0.08);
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

/** Registrazioni vere (fonti e licenze in public/audio/ambient/FONTI.json). */
function loadAmbient(audio: AudioContext, kind: Exclude<AmbientKind, "nessuno">) {
  if (ambientLoading.has(kind)) return;
  ambientLoading.add(kind);
  void fetch(asset(`/audio/ambient/${kind}.mp3`))
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.arrayBuffer();
    })
    .then((data) => audio.decodeAudioData(data))
    .then((buffer) => {
      ambientBuffers[kind] = buffer;
      if (ambientWanted) startWater();
    })
    .catch(() => {
      /* Registrazione non disponibile: si resta senza ambiente. */
    })
    .finally(() => ambientLoading.delete(kind));
}

const ambientGain = () => 0.08 + waterMix * 0.36;

export function startWater() {
  ambientWanted = true;
  if (ambientKind === "nessuno") return;
  const audio = context();
  const dest = bed;
  if (!dest || water) return;
  const buffer = ambientBuffers[ambientKind];
  if (!buffer) {
    loadAmbient(audio, ambientKind);
    return;
  }
  const src = audio.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const gain = audio.createGain();
  const now = audio.currentTime;
  gain.gain.value = 0.04;
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.linearRampToValueAtTime(ambientGain(), now + 1.2);
  src.connect(gain);
  gain.connect(dest);
  src.start(now);
  water = { src, gain };
}

/** Cambia l'ambiente: se sta già suonando, passa al nuovo con una breve dissolvenza. */
export function setAmbient(kind: AmbientKind) {
  const was = ambientWanted;
  ambientKind = kind;
  if (was) stopWater(1.2);
  if (was) startWater();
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
      node.gain.disconnect();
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
  // taglia le frequenze acute taglienti dell'attrito
  const soften = audio.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 2200;
  soften.Q.value = 0.5;
  out.connect(soften);
  soften.connect(pan);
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
      osc.frequency.value = bowlFrequency(bowl, pitchScale) * mode.ratio + offset;
      osc.connect(g);
      osc.start(now);
      oscs.push(osc);
    }
  }
  // attrito: rumore stretto attorno alla fondamentale, appena percepibile
  // rumore lungo e morbido (scuro, senza ripetizione percepibile): il buffer corto da 0,14 s ripetuto dava un ronzio ruvido
  if (!rubNoiseBuffer || rubNoiseBuffer.sampleRate !== audio.sampleRate) {
    const length = Math.floor(audio.sampleRate * 4);
    rubNoiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = rubNoiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      data[i] = last * 6;
    }
  }
  const noise = audio.createBufferSource();
  noise.buffer = rubNoiseBuffer;
  noise.loop = true;
  const band = audio.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = bowlFrequency(bowl, pitchScale) * 2;
  band.Q.value = 2.5;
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
  rub.partials[1]?.gain.setTargetAtTime(0.06 + 0.45 * amp * bright + 0.25 * screech + 0.5 * bloom, now, bloom ? 1.2 : 0.2);
  rub.partials[2]?.gain.setTargetAtTime(0.02 + 0.25 * amp * amp * bright + 0.2 * screech + 0.16 * bloom, now, bloom ? 1.6 : 0.2);
  rub.noiseGain.gain.setTargetAtTime(amp * 0.006 + screech * 0.015, now, 0.3);
  rub.band.frequency.setTargetAtTime(bowlFrequency(BOWL_BY_ID[rub.id], pitchScale) * (2 + 3 * screech), now, 0.2);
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

export type DroneKind = "nessuno" | "om" | "terra" | "cristallo";
const DRONES: Record<Exclude<DroneKind, "nessuno">, number[]> = {
  om: [136.1, 136.6, 272.2],
  terra: [68.05, 102.07, 102.4],
  cristallo: [544.4, 816.6, 817.5],
};
let drone: { oscs: OscillatorNode[]; gain: GainNode } | null = null;

/** Suono di fondo continuo, con un lento battimento tra le voci. */
export function setDrone(kind: DroneKind) {
  if (drone && ctx) {
    const old = drone;
    drone = null;
    old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
    for (const osc of old.oscs) osc.stop(ctx.currentTime + 3);
  }
  if (kind === "nessuno") return;
  const audio = context();
  if (!master) return;
  if (audio.state !== "running") void audio.resume();
  const gain = audio.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(kind === "cristallo" ? 0.025 : 0.07, audio.currentTime, 1.5);
  gain.connect(master);
  const oscs = DRONES[kind].map((hz) => {
    const osc = audio.createOscillator();
    osc.frequency.value = hz;
    osc.connect(gain);
    osc.start();
    return osc;
  });
  drone = { oscs, gain };
}

export function silence() {
  setDrone("nessuno");
  ambientWanted = false;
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
  setDrone("nessuno");
  ambientWanted = false;
  stopBath();
  stopWater(seconds);
  for (const id of [...sustaining]) sustaining.delete(id);
  for (const id of BOWLS) stopVoice(id.id, seconds);
}
