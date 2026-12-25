import type { Snapshot } from "./engine.ts";

/** Implemented by the DOM-element and canvas renderers. */
export interface BoardRenderer {
  render(snapshot: Snapshot): void;
}
