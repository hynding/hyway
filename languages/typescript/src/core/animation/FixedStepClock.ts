/** Input to `getFixedSteps`: time left over from the last frame plus the time since it. */
export interface FixedStepClock {
  /** Leftover milliseconds not yet spent on a step. */
  carriedMs: number;
  /** Milliseconds since the last frame. */
  elapsedMs: number;
  /** Length of one fixed step. */
  stepMs: number;
  /** Most steps to run in one frame, so a long pause (a background tab) doesn't run a burst. */
  maxSteps: number;
}
