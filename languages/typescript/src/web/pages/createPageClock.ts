import { createClock } from "./createClock.js";
import { createSteadyClock } from "./createSteadyClock.js";
import type { PageClock } from "./PageClock.js";

/** What has the clock of a page run, wait or stand still as a snapshot of its game asks for. */
type FollowGame<Snapshot> = (snapshot: Snapshot) => void;

/**
 * Starts the clock of a page, none for a game without one. `run` does an action and shows its
 * outcome.
 */
export const createPageClock = <Snapshot>(
  pageClock: PageClock<Snapshot> | undefined,
  run: (action: () => void) => void,
): FollowGame<Snapshot> => {
  if (pageClock === undefined) return () => undefined;
  if ("getDelay" in pageClock) {
    const clock = createClock(() => {
      run(() => {
        pageClock.tick();
      });
    });
    return (snapshot) => {
      clock.schedule(pageClock.getDelay(snapshot));
    };
  }
  const clock = createSteadyClock(pageClock.stepMs, (times) => {
    run(() => {
      if ("tickTimes" in pageClock) pageClock.tickTimes(times);
      else for (let done = 0; done < times; done++) pageClock.tick();
    });
  });
  return (snapshot) => {
    if (pageClock.isRunning(snapshot)) clock.run();
    else clock.stop();
  };
};
