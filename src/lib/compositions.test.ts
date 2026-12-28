import assert from "node:assert/strict";
import test from "node:test";
import { makeComposition, type PathId } from "./compositions.ts";
import type { BowlId } from "./bowls.ts";

const allBowls: BowlId[] = ["ultabati", "jambati", "lingam", "thadobati", "manipuri", "mani", "naga"];

test("la generazione parametrica è ripetibile a parità di impostazioni", () => {
  const options: { path: PathId; minutes: number; density: number; interval: number; bowls: BowlId[] } = { path: "parametrica", minutes: 5, density: 0.5, interval: 9000, bowls: ["thadobati", "mani"] };
  assert.deepEqual(makeComposition(options), makeComposition(options));
});

test("la sequenza parametrica usa soltanto le campane selezionate e rispetta la durata", () => {
  const events = makeComposition({ path: "parametrica", minutes: 5, density: 0.7, interval: 8000, bowls: ["mani", "naga"] });
  assert.ok(events.length > 2);
  assert.ok(events.every((event) => ["mani", "naga"].includes(event.id)));
  assert.ok(events.every((event) => event.at >= 0 && event.at <= 300_000));
  assert.deepEqual(events.slice(-2).map((event) => event.at), [288_000, 294_000]);
});

test("una lista campane vuota ripiega in modo deterministico sulla Thadobati", () => {
  const events = makeComposition({ path: "parametrica", minutes: 1, density: 0.5, interval: 4000, bowls: [] });
  assert.ok(events.every((event) => event.id === "thadobati"));
});

test("i tre percorsi composti includono ingresso e dissolvenza entro la durata", () => {
  for (const path of ["riposo", "respiro", "concentrazione"] as const) {
    const events = makeComposition({ path, minutes: 5, density: 0.5, interval: 9000, bowls: allBowls });
    assert.ok(events.length > 3, `${path} deve contenere sviluppo musicale`);
    assert.equal(events[0]?.at, 5000, `${path} deve iniziare gradualmente`);
    assert.deepEqual(events.slice(-2).map((event) => event.at), [288_000, 294_000]);
    assert.ok(events.every((event) => event.at <= 300_000));
  }
});



test("il flusso continuo dura ore, è ordinato e ogni giro è diverso", async () => {
  const { makeEndless } = await import("./compositions.ts");
  const events = makeEndless({ path: "riposo", density: 0.5, interval: 8000, bowls: ["thadobati"] });
  assert.ok(events[events.length - 1]!.at > 5 * 60 * 60_000);
  for (let i = 1; i < events.length; i += 1) assert.ok(events[i]!.at >= events[i - 1]!.at);
  const chunk = 12 * 60_000 + 15_000;
  const first = events.filter((e) => e.at < chunk).map((e) => e.id + e.at);
  const second = events.filter((e) => e.at >= chunk && e.at < 2 * chunk).map((e) => e.id + (e.at - chunk));
  assert.notDeepEqual(first, second);
  const song = makeEndless({ path: "alba", density: 0.5, interval: 8000, bowls: [] });
  assert.ok(song[song.length - 1]!.at > 5 * 60 * 60_000);
});
