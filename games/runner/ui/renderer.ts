import type { Snapshot } from "./engine.ts";

/** Implemented by the DOM-element and canvas renderers. */
export interface SceneRenderer {
  render(snapshot: Snapshot): void;
}
