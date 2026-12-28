import type { GameEvent, ListMove } from "../typescript/src/index.ts";
import type { Snapshot } from "./engine.ts";

/** What a renderer draws: the state, what the last action caused, and a suggested pour. */
export interface View {
  snapshot: Snapshot;
  events: readonly GameEvent[];
  hint: ListMove | null;
}

/** Implemented by the DOM-element and canvas renderers. */
export interface BoardRenderer {
  render(view: View): void;
  /** Calls `listener` with the queue the player clicks or taps. */
  onQueueClick(listener: (queue: number) => void): void;
}
