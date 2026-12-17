import type { FixedStepClock } from "./FixedStepClock.js";

/**
 * Fixed-timestep accumulator: how many whole steps fit in the carried plus elapsed time, and what is left over.
 * Past `maxSteps` the extra time is dropped. Throws a RangeError when `stepMs` is not positive.
 */
export const getFixedSteps = (clock: FixedStepClock): { steps: number; carriedMs: number } => {
  if (!(clock.stepMs > 0)) {
    throw new RangeError("step ms must be positive");
  }
  const total = clock.carriedMs + Math.max(0, clock.elapsedMs);
  const steps = Math.floor(total / clock.stepMs);
  if (steps > clock.maxSteps) {
    return { steps: clock.maxSteps, carriedMs: 0 };
  }
  return { steps, carriedMs: total - steps * clock.stepMs };
};
