import { getPresent, type LibraryWorld } from "./world";

/** Has the scenario's window keep its timers for the scenario to run. */
export const keepTimers = (world: LibraryWorld): void => {
  const { window } = getPresent(world.dom, "the HTML");
  const { timers } = world;
  Object.assign(window, {
    setTimeout: (run: () => void, delay: number) => timers.push({ run, delay, isDue: true }),
    clearTimeout: (id: number) => {
      const timer = timers[id - 1];
      if (timer !== undefined) timer.isDue = false;
    },
  });
};
