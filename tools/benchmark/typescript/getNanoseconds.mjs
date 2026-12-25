import { performance } from "node:perf_hooks";

const ROUNDS = 7;
/** Long enough that a round is not a matter of the clock, and that the engine has warmed up. */
const ROUND_MILLISECONDS = 200;
const NANOSECONDS_PER_MILLISECOND = 1e6;

const getRoundNanoseconds = (run) => {
  const start = performance.now();
  let calls = 0;
  let elapsed = 0;
  while (elapsed < ROUND_MILLISECONDS) {
    calls += run();
    elapsed = performance.now() - start;
  }
  return (elapsed * NANOSECONDS_PER_MILLISECOND) / calls;
};

/**
 * Nanoseconds per call, the middle one of several rounds. `run` makes some calls and returns
 * how many it made.
 */
export const getNanoseconds = (run) => {
  const rounds = Array.from({ length: ROUNDS }, () => getRoundNanoseconds(run));
  rounds.sort((left, right) => left - right);
  return rounds[Math.floor(ROUNDS / 2)];
};
