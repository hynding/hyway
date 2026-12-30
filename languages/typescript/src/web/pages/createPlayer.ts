import type { PagePlay } from "./PagePlay.js";

/** Does the steps of one play at a time. */
interface Player {
  /** Starts a play in place of the one going on, if any. */
  start(play: PagePlay): void;
  stop(): void;
}

/** What does a play's steps, each through `run` once its milliseconds are over. */
export const createPlayer = (run: (step: () => void) => void): Player => {
  let timer: number | null = null;

  const stop = (): void => {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  };
  const start = ({ answer, ms, steps }: PagePlay): void => {
    stop();
    const [next, ...rest] = steps;
    if (next === undefined) return;
    timer = window.setTimeout(() => {
      run(next);
      start({ answer, ms, steps: rest });
    }, ms);
  };
  return { start, stop };
};
