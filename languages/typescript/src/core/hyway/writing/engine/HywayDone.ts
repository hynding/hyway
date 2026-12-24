import type { HywayItem } from "../../HywayItem.js";

/**
 * One thing an engine does for a host: the transition `item` under the `name` the host
 * calls it by. Each input is given in its own way: `options` are the ones the engine was
 * started with, `random` is the engine's own, and a `choice` comes from the host as its
 * word. `isStarting` says the item starts a new state where the others change the one
 * there is, `isAnswering` that it provides a yes or no, `isEventful` that it reports events.
 */
export interface HywayDone {
  readonly name: string;
  readonly item: HywayItem;
  readonly inputs: readonly {
    readonly name: string;
    readonly type: string;
    readonly kind: "options" | "random" | "choice";
  }[];
  readonly isStarting: boolean;
  readonly isAnswering: boolean;
  readonly isEventful: boolean;
}
