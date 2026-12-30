import type { Direction } from "../../core/math/geometry/Direction.js";

/** How `bindDirectionInput` reads swipes and which keys it maps. */
export interface DirectionInputOptions {
  /** Minimum finger travel in px before a touch counts as a swipe. */
  swipeThreshold?: number;
  /** Extra keys by `KeyboardEvent.key`, e.g. `{ i: 'up' }`. */
  keys?: Record<string, Direction>;
  /** Whether a key or the start of a touch was meant for something else; never when left out. */
  isIgnored?: (event: Event) => boolean;
}
