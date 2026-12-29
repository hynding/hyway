import type { GridPoint } from "../../core/index.js";

/** A picture that fills one cell of a board. */
export interface BoardSprite {
  /** Where the picture is loaded from. */
  readonly url: string;
  readonly at: GridPoint;
  /** Degrees clockwise the picture is turned by; none when left out. */
  readonly turn?: number;
}
