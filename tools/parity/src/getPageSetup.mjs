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
 * The script a page runs before its own: `Math.random`, which a TypeScript engine draws from, gives
 * what a Rust engine seeded with `seed` draws. Playwright's own clock lets the few milliseconds
 * it took to stop it into `performance.now` and the times of frames, so both are made anew.
 */
export const getPageSetup = (seed) =>
  `Math.random = (${getSplitMixRandom})(${seed >>> 0}); (${countTimeFrom})(${seed});`;
