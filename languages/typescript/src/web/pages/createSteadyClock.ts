import { getFixedSteps } from "../../core/index.js";

/** Most ticks to catch up with before one frame. What a longer stall missed is left out. */
const MAX_TICKS_PER_FRAME = 5;

/** A clock that runs or stands still. */
interface SteadyClock {
  /** Has the clock run; one that runs already goes on as it was. */
  run(): void;
  stop(): void;
}

/**
 * A clock that ticks every `stepMs` milliseconds while it runs, counted from its first frame. It
 * calls `tick` before a frame that any ticks are due for, with how many.
 */
export const createSteadyClock = (stepMs: number, tick: (times: number) => void): SteadyClock => {
  let frame: number | null = null;
  let last: number | null = null;
  let carriedMs = 0;

  const step = (now: number): void => {
    frame = requestAnimationFrame(step);
    const elapsedMs = now - (last ?? now);
    const due = getFixedSteps({ carriedMs, elapsedMs, stepMs, maxSteps: MAX_TICKS_PER_FRAME });
    ({ carriedMs } = due);
    last = now;
    if (due.steps > 0) tick(due.steps);
  };

  return {
    run() {
      frame ??= requestAnimationFrame(step);
    },
    stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      last = null;
      carriedMs = 0;
    },
  };
};
