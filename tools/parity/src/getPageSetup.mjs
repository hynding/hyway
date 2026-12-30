import { getSplitMixRandom } from "./getSplitMixRandom.mjs";

/** Runs in the page: times count from `start` on its clock, and frames come every 50 ms of them (few, as each one takes real time to draw). */
const countTimeFrom = (start) => {
  const { Date, performance, setTimeout, clearTimeout } = globalThis;
  const frame = 50;
  performance.now = () => Date.now() - start;
  globalThis.requestAnimationFrame = (draw) =>
    setTimeout(
      () => {
        draw(performance.now());
      },
      frame - (performance.now() % frame),
    );
  globalThis.cancelAnimationFrame = clearTimeout;
};

/**
 * Runs in the page: a TypeScript engine is handed `Math.random` when its game is made, and a Rust
 * one is seeded with the time then, so each game made draws anew from a generator seeded alike.
 */
const seedRandomByTime = (getRandom) => {
  const { Date, Math } = globalThis;
  Object.defineProperty(Math, "random", { get: () => getRandom(Date.now() >>> 0) });
};

/**
 * The script a page runs before its own. Playwright's own clock lets the few milliseconds it took
 * to stop it into `performance.now` and the times of frames, so both are made anew.
 */
export const getPageSetup = (start) =>
  `(${seedRandomByTime})(${getSplitMixRandom}); (${countTimeFrom})(${start});`;
