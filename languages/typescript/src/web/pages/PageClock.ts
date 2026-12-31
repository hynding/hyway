/**
 * What ticks for a game, in one of two ways. One waits after each tick for as long as the game then
 * says. The other keeps a steady pace however fast the page is drawn: it ticks before each frame
 * as often as the time since the last asks for, and the page is drawn once for all of them.
 */
export type PageClock<Snapshot> =
  | {
      /** The milliseconds until the next tick, or null while the clock stands still. */
      getDelay(snapshot: Snapshot): number | null;
      tick(): void;
    }
  | ({
      /** The milliseconds from each tick to the next. */
      readonly stepMs: number;
      isRunning(snapshot: Snapshot): boolean;
    } & (
      | { tick(): void }
      | {
          /** Does all the ticks before one frame, for a page that shows what they report together. */
          tickTimes(times: number): void;
        }
    ));
