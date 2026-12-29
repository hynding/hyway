import type { GridPoint } from "../../core/index.js";

/** A picture that fills one cell of a board. */
export interface BoardSprite {
  /** Where the picture is loaded from. */
  readonly url: string;
  readonly at: GridPoint;
  /** Degrees clockwise the picture is turned by; none when left out. */
  readonly turn?: number;
  /**
   * What the picture is known by from one scene to the next, for one that slides to its new cell
   * when it moves. No other picture of the scene has the same.
   */
  readonly id?: string | number;
  /** Whether the picture grows to its size when it is new to the board. */
  readonly isPoppingIn?: boolean;
  /** Whether the picture fades away when it leaves the board. */
  readonly isFadingOut?: boolean;
}
