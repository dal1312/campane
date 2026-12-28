import assert from "node:assert/strict";
import test from "node:test";
import { runProgram } from "./program-scheduler.ts";

// In Node non esistono window né Worker: il ticker usa il ripiego su setInterval.
(globalThis as unknown as { window: typeof globalThis }).window = globalThis;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ev = (at: number, id = "thadobati") => ({ at, id: id as never, level: 0.7 });

test("consegna in anticipo i colpi nella finestra e chiude a fine programma", async () => {
  const played: { at: number; delay: number }[] = [];
  const shown: number[] = [];
  let finished = 0;
  runProgram([ev(100), ev(400), ev(9000)], 0, 700, {
    play: (e, delay) => played.push({ at: e.at, delay }),
    show: (e) => shown.push(e.at),
    finish: () => (finished += 1),
  });
  await sleep(1100);
  assert.deepEqual(
    played.map((p) => p.at),
    [100, 400],
  );
  assert.ok(played.every((p) => p.delay >= 0 && p.delay <= 0.5));
  assert.deepEqual(shown, [100, 400]);
  assert.equal(finished, 1);
});

test("riprendendo da metà salta i colpi già passati", async () => {
  const played: number[] = [];
  runProgram([ev(100), ev(500), ev(800)], 450, 1500, {
    play: (e) => played.push(e.at),
    show: () => {},
    finish: () => {},
  });
  await sleep(1000);
  assert.deepEqual(played, [500, 800]);
});

test("lo stop impedisce altri colpi e il finish", async () => {
  const played: number[] = [];
  let finished = 0;
  const stop = runProgram([ev(600)], 0, 800, {
    play: (e) => played.push(e.at),
    show: () => {},
    finish: () => (finished += 1),
  });
  stop();
  await sleep(1000);
  assert.deepEqual(played, []);
  assert.equal(finished, 0);
});
