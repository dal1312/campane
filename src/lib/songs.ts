import type { BowlId } from "@/lib/bowls";
import type { CompositionEvent } from "@/lib/compositions";

const IDS: BowlId[] = ["ultabati", "jambati", "lingam", "thadobati", "manipuri", "mani", "naga"];

export type SongId = "alba" | "ninnananna" | "onde" | "campanile" | "mantra" | "sera" | "rugiada" | "cammino" | "tempio" | "stelle" | "risveglio" | "notte";
type Section = { notes: string; repeat?: number; gain?: number; beat?: number; shift?: number; with?: string };
type Song = { id: SongId; title: string; detail: string; beat: number; sections: Section[] };

/**
 * Brani già pronti. Ogni numero è una campana (0 Ultabati … 6 Naga), "-" è una pausa di un battito,
 * "a+b" suona due campane quasi insieme, il suffisso "p" è piano e "f" è forte.
 */
export const SONGS: Song[] = [
  {
    id: "alba",
    title: "Alba",
    detail: "Sale piano dalle basse alle acute",
    beat: 2800,
    sections: [
      { notes: "0p - 1p - 2p - 3 - - -", repeat: 2, gain: 0.85 },
      { notes: "3 - 4 - 5 - 4 - 3 - - -", repeat: 2, with: "0p - - - - - - - - - - -" },
      { notes: "4 - 5 - 6f - 5 - 4 - 3 - - -", with: "1+2p - - - - - 0p - - - - - -" },
      { notes: "3p - 2p - 1p - 0p - - - - -", gain: 0.8 },
    ],
  },
  {
    id: "ninnananna",
    title: "Ninna nanna",
    detail: "Tempo di valzer, dondola dolce",
    beat: 1900,
    sections: [
      { notes: "0p - - 2p - - 3p - - - - -", gain: 0.7 },
      { notes: "3f 5p 4p 3f 5p 4p 2f 4p 3p - - -", repeat: 3, with: "1p - - - - - - - - - - -" },
      { notes: "5f 6p 5p 4f 5p 4p 3f 4p 3p - - -", repeat: 2, with: "2+3p - - - - - - - - - - -" },
      { notes: "3p 2p - 0p - - - - -", gain: 0.6 },
    ],
  },
  {
    id: "onde",
    title: "Onde",
    detail: "Coppie che vanno e vengono",
    beat: 3300,
    sections: [
      { notes: "0+1+2 - - 1+2+3 - - 2+3+5 - - 3+6 - - - -", repeat: 2, gain: 0.9 },
      { notes: "3+6 - - 2+3+5 - - 1+2+3 - - 0+1+2f - - - - -" },
      { notes: "0+2p - - - - - - -", gain: 0.7 },
    ],
  },
  {
    id: "campanile",
    title: "Campanile",
    detail: "Rintocchi lenti e risposte",
    beat: 1900,
    sections: [
      { notes: "1+2+3f - - - - - 3 - - - - - 3p - - - - - - -", repeat: 2 },
      { notes: "0+2f - - - - - 2 - 3 - 4f - - - - - - -", repeat: 2, gain: 0.95 },
      { notes: "3p - - - - - 1p - - - - - 0p - - - - - - - - -", gain: 0.8 },
    ],
  },
  {
    id: "mantra",
    title: "Mantra",
    detail: "Un battito costante e regolare",
    beat: 3000,
    sections: [
      { notes: "3p - 2p - 3p - 2p - 3p - 2p - 6p - - -", repeat: 5, gain: 0.9, with: "0p - - - - - - - - - - - - - - -  - - - - - - - - 1p - - - - - - -" },
      { notes: "3 - 2 - 3 - 2 - 4f - 3 - 2 - - -", repeat: 2, with: "0+1p - - - - - - - - - - - - - -" },
      { notes: "3p - - - 2p - - - 0p - - - - - - -", gain: 0.7 },
    ],
  },
  {
    id: "sera",
    title: "Sera",
    detail: "Scende lenta verso il silenzio",
    beat: 3000,
    sections: [
      { notes: "6p - 5p - 4 - 3 - 2 - 1 - 0f - - - - -", repeat: 2 },
      { notes: "0+2 - - - 1+3 - - - 0+1+2f - - - - - - -", gain: 0.85 },
      { notes: "1p - - 0p - - - - - - -", gain: 0.6 },
    ],
  },
  {
    id: "rugiada",
    title: "Rugiada",
    detail: "Gocce acute e leggere, senza fretta",
    beat: 1700,
    sections: [
      { notes: "6p - - - 4p - - - 5p - - - - 6p - - - 4p - - - - 5p - - -", repeat: 3, gain: 0.9, with: "- - - 3p - - - - - 3+5p - - - - -" },
      { notes: "4p - - - 5p - - - 6p - - - 5p - - - - 4p - - -", repeat: 2, gain: 0.75 },
      { notes: "4p - - - - - - 3p - - - - - - -", gain: 0.5 },
    ],
  },
  {
    id: "cammino",
    title: "Cammino",
    detail: "La stessa frase, un gradino più in alto",
    beat: 2000,
    sections: [
      { notes: "0p 1p 2p 1p 0p - 1p 2p 3p 2p 1p - - -", gain: 0.8 },
      { notes: "0 1 2 1 0 - 1 2 3 2 1 - - -", shift: 1 },
      { notes: "0 1 2 1 0 - 1 2 3 2 1 - - -", shift: 2, with: "0p - - - - - - -" },
      { notes: "0 1 2 1 0 - 1 2 3 2 1 - - -", shift: 3, gain: 1.1, with: "1+2p - - - - - - - 0p - - - - -" },
      { notes: "0p 1p 2p 1p 0p - - - - -", shift: 0, gain: 0.6 },
    ],
  },
  {
    id: "tempio",
    title: "Tempio",
    detail: "Suoni profondi e lunghi, coppie lente",
    beat: 3500,
    sections: [
      { notes: "0p - - - - - 1p - - - - - 2p - - - - -", gain: 0.8 },
      { notes: "0+1+2 - - - 1+2+3 - - - 2+3+5 - - - 3+5f - - - - -" },
      { notes: "1+2p - - - - - 0+1p - - - - - - - -", gain: 0.6 },
    ],
  },
  {
    id: "stelle",
    title: "Stelle",
    detail: "Domande basse, risposte luminose",
    beat: 1800,
    sections: [
      { notes: "1p - - 3+5p - - - - - 2p - - 3+5p - - - - - 3p - - 3+6p - - - - - -", gain: 0.85 },
      { notes: "3+6 - - 3 - - - - - 3+5 - - 2 - - - - - 2+3+5f - - 1 - - - - - -", gain: 0.95 },
      { notes: "3p - - 6p - - - - - 0p - - - - - - -", gain: 0.5 },
    ],
  },
  {
    id: "risveglio",
    title: "Risveglio",
    detail: "Il ritmo accelera piano, poi si ferma",
    beat: 3800,
    sections: [
      { notes: "2p - - 3p - - 4p - -", gain: 0.7 },
      { notes: "2 - 3 - 4 - 3 - 4 -", beat: 2800 },
      { notes: "3 4 5 4 3 4 5 4 3 5", beat: 2000, gain: 1.05 },
      { notes: "4 5 6 5 4 5 6 5 6f", beat: 1500, gain: 1.1 },
      { notes: "2+3+5f - - - - - - - - - 1+2p - - - - - - 0+1p - - - - - - - -", beat: 3200, gain: 0.8 },
    ],
  },
  {
    id: "notte",
    title: "Notte",
    detail: "Pochi suoni bassi, molto silenzio",
    beat: 3200,
    sections: [
      { notes: "0+1+2p - - - 1p - - - 0p - - - 2p - - -", repeat: 2, gain: 0.6 },
      { notes: "2p - 3p - - - 2p - 1p - - -", repeat: 2, gain: 0.6 },
      { notes: "0p - - - - - - -", gain: 0.5 },
    ],
  },
];

export const SONG_BY_ID = Object.fromEntries(SONGS.map((song) => [song.id, song])) as Record<SongId, Song>;
export function isSong(id: string): id is SongId {
  return id in SONG_BY_ID;
}

const START_MS = 3_000;
const TAIL_MS = 14_000;

/** Eventi del brano e durata totale (compresa la coda in cui l'ultima campana svanisce). */
export function makeSong(id: SongId): { events: CompositionEvent[]; durationMs: number } {
  const song = SONG_BY_ID[id];
  const events: CompositionEvent[] = [];
  let t = START_MS;
  let n = 0;
  const wobble = (k: number) => (Math.imul(k + 1, 2654435761) >>> 0) / 4294967296 - 0.5;
  for (const section of song.sections) {
    const gain = section.gain ?? 1;
    for (let r = 0; r < (section.repeat ?? 1); r += 1) {
      const voice2 = (section.with ?? "").split(/\s+/).filter(Boolean);
      let ti = 0;
      for (const main of section.notes.split(/\s+/).filter(Boolean)) {
        const extra = voice2.length ? voice2[(r * section.notes.split(/\s+/).filter(Boolean).length + ti) % voice2.length]! : "-";
        ti += 1;
        for (const token of [main, extra]) {
          if (token === "-") continue;
          const mark = token.endsWith("p") ? "p" : token.endsWith("f") ? "f" : "";
          const base = mark === "p" ? 0.42 : mark === "f" ? 0.88 : 0.64;
          const parts = (mark ? token.slice(0, -1) : token).split("+");
          parts.forEach((part, i) => {
            const bowl = IDS[Number(part) + (section.shift ?? 0)];
            n += 1;
            const level = base * gain * (1 + wobble(n * 3) * 0.12);
            if (bowl) events.push({ at: Math.round(t + i * 130 + wobble(n) * 200), id: bowl, level: Math.min(1, Math.max(0.12, level)) });
          });
        }
        t += section.beat ?? song.beat;
      }
    }
  }
  const last = events.reduce((m, e) => Math.max(m, e.at), 0);
  return { events: events.sort((a, b) => a.at - b.at), durationMs: Math.max(t, last + TAIL_MS) };
}
