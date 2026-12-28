import assert from "node:assert/strict";
import test from "node:test";
import { SONGS, makeSong } from "./songs.ts";

test("ogni brano ha eventi ordinati, campane valide e una coda dopo l'ultimo colpo", () => {
  for (const song of SONGS) {
    const { events, durationMs } = makeSong(song.id);
    assert.ok(events.length > 12, song.id);
    for (let i = 1; i < events.length; i += 1) assert.ok(events[i]!.at >= events[i - 1]!.at, song.id);
    for (const e of events) assert.ok(e.level >= 0.12 && e.level <= 1, song.id);
    assert.ok(durationMs > events[events.length - 1]!.at + 10_000, song.id);
    assert.ok(durationMs < 15 * 60_000, song.id);
  }
});

test("il brano è sempre lo stesso", () => {
  assert.deepEqual(makeSong("alba"), makeSong("alba"));
});
