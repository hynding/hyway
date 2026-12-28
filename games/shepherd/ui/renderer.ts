import type { Snapshot } from "./engine.ts";

/** Implemented by the DOM-element and canvas renderers: draws both pens and the waiting critter. */
export interface FieldRenderer {
  render(snapshot: Snapshot): void;
}
