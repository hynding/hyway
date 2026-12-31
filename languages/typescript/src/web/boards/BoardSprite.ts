import type { Direction, GridPoint, GridSize } from "../../core/index.js";
import type { SpriteMotion } from "./SpriteMotion.js";

/** A picture on a board, which fills one cell unless it says otherwise. */
export interface BoardSprite {
  /** Where the picture is loaded from. */
  readonly url: string;
  /** The cell the picture fills. It may lie between cells. */
  readonly at: GridPoint;
  /** How many cells the picture is wide and high, one number for both; one each when left out. */
  readonly size?: GridSize | number;
  /** Whether the middle of the picture is `at`, and not its top left corner. */
  readonly isCentred?: boolean;
  /** Whether the picture is in the middle of the cell `at`, and not at its top left corner. */
  readonly isInCell?: boolean;
  /** Whether the middle of the picture's bottom edge is `at`, and not its top left corner. */
  readonly isStanding?: boolean;
  /**
   * The part of the picture that shows, the first being 0, for a file that holds `count` parts of
   * the same width side by side. The whole picture shows when it is left out.
   */
  readonly frame?: { readonly index: number; readonly count: number };
  /**
   * How many cells to the left the picture has moved, for one that is repeated across the whole
   * board, such as the ground under a runner. It shows whole and is not turned.
   */
  readonly scrolledBy?: number;
  /** Degrees clockwise the picture is turned by; none when left out. */
  readonly turn?: number;
  /** How much of what lies under the picture it hides, from 0 to 1; all of it when left out. */
  readonly opacity?: number;
  /**
   * What stands in the picture in place of its blanks, by their names: `{ hue: 120 }` fills each
   * `{hue}` in an SVG file.
   */
  readonly blanks?: Readonly<Record<string, string | number>>;
  /**
   * What the picture is known by from one scene to the next, for one that slides to its new cell
   * when it moves. No other picture of the scene has the same.
   */
  readonly id?: string | number;
  /** Whether the picture grows to its size when it is new to the board. */
  readonly isPoppingIn?: boolean;
  /** Whether the picture falls into its place when it is new to the board. */
  readonly isDroppingIn?: boolean;
  /** Whether the picture fades away when it leaves the board. */
  readonly isFadingOut?: boolean;
  /** Whether the picture shakes once as this scene is shown. */
  readonly isShaking?: boolean;
  /** Whether the picture glows once as this scene is shown. */
  readonly isGlowing?: boolean;
  /**
   * What the picture does by itself: the first of these that is not false. It does so once for each
   * moment of the scene and then stays as it ends, but one that freezes or breathes goes on for as
   * long as the scenes say so.
   */
  readonly motions?: readonly (SpriteMotion | false)[];
  /**
   * Whether the picture comes for one moment and goes by itself: it is put on the board as a scene
   * of another moment is shown, and stays until its motion ends, whatever the scenes after it hold.
   * One with no motion that ends never comes. It is only looked at, and moves in no other way.
   */
  readonly isOnce?: boolean;
  /** What a screen reader calls the picture; one with no name is only looked at. */
  readonly name?: string;
  /**
   * What happens when the player presses the picture. One without it lets a press through. One that
   * has a name too is a button that keys reach.
   */
  readonly press?: () => void;
  /** What happens when the player swipes from the picture, with a mouse or a finger. */
  readonly swipe?: (direction: Direction) => void;
}
