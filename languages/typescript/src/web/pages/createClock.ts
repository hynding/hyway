/** What waits for a game's next tick. */
interface Clock {
  /** Waits `delay` milliseconds for the tick; one that is due already comes when it was going to. */
  schedule(delay: number | null): void;
}

/** A clock that calls `tick` once for each time it is scheduled. It stands still for null. */
export const createClock = (tick: () => void): Clock => {
  let timer: number | null = null;
  return {
    schedule(delay) {
      if (delay === null) {
        if (timer !== null) window.clearTimeout(timer);
        timer = null;
        return;
      }
      timer ??= window.setTimeout(() => {
        timer = null;
        tick();
      }, delay);
    },
  };
};
