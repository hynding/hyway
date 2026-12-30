import type { Animation, GridSize } from "../../core/index.js";

/**
 * A picture and the poses it has. Its file holds `frames` parts of the same width side by side, and
 * each of its `poses`, by its name, says which of them show one after the other.
 */
export interface PosedPicture {
  /** Where the picture is loaded from. */
  readonly url: string;
  /** How many cells a frame is wide and high. */
  readonly size: GridSize;
  readonly frames: number;
  readonly poses: Readonly<Partial<Record<string, Animation>>>;
}
