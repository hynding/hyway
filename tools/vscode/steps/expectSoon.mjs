import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

const TRIES_MS = 15_000;
const PAUSE_MS = 50;

/** Reads again and again until it gives `expected`, or fails with what it gave last. */
export async function expectSoon(read, expected) {
  const end = Date.now() + TRIES_MS;
  let found = await read();
  while (JSON.stringify(found) !== JSON.stringify(expected) && Date.now() < end) {
    await wait(PAUSE_MS);
    found = await read();
  }
  assert.deepEqual(found, expected);
}
