import type { HywayAction } from "./HywayAction.js";
import type { HywayExpression } from "./HywayExpression.js";
import type { HywayMotion } from "./HywayMotion.js";

/** A name with values in it, as a message has them. */
type Named = readonly (string | HywayExpression)[];

/**
 * What a `draw` sentence says of its picture. `at` is a cell, or a place between cells as a new
 * grid point. A picture fills one cell unless it says how `wide` or `high` it is; one of them
 * alone counts for both, but for `high`, which leaves the width at a cell. `turn` is what it is
 * turned to face, and the `id` of a picture that slides tells it from the others. `blanks` fill
 * what the picture's file leaves open, `pressed` is what a press does, and `named` is what a screen
 * reader calls it. The picture shakes or glows once when the condition of that name holds.
 * `posed` is the pose it has been in for so many `ticks`, and `scrolledBy` how far to the left one
 * that is repeated across the board has moved. `swiped` is what a swipe from it does, handed the
 * way it goes, `faded` how much of what lies under it it hides, and of its `motions` it does the
 * first whose condition holds. One that `isOnce` is drawn once for the events it shows and stays until
 * it has moved. `isBetween` says its place is one between cells.
 */
export interface HywayDrawing {
  readonly picture: Named;
  readonly at: HywayExpression;
  readonly wide: HywayExpression | null;
  readonly high: HywayExpression | null;
  readonly turn: HywayExpression | null;
  readonly id: HywayExpression | null;
  readonly blanks: readonly { readonly name: string; readonly value: HywayExpression }[];
  readonly pressed: HywayAction | null;
  readonly named: Named | null;
  readonly shaking: HywayExpression | null;
  readonly glowing: HywayExpression | null;
  readonly posed: { readonly pose: HywayExpression; readonly ticks: HywayExpression } | null;
  readonly scrolledBy: HywayExpression | null;
  readonly swiped: HywayAction | null;
  readonly faded: HywayExpression | null;
  readonly motions: readonly HywayMotion[];
  readonly isBetween: boolean;
  readonly isCentred: boolean;
  readonly isStanding: boolean;
  readonly isPoppingIn: boolean;
  readonly isDroppingIn: boolean;
  readonly isFadingOut: boolean;
  readonly isOnce: boolean;
}
