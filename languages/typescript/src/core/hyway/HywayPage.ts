import type { HywayAction } from "./HywayAction.js";
import type { HywayExpression } from "./HywayExpression.js";
import type { HywayPageButton } from "./HywayPageButton.js";
import type { HywaySentence } from "./HywaySentence.js";

/** A name on the page, such as a key's or a button's label, and what of the engine it does. */
interface PageAction {
  readonly name: string;
  readonly action: HywayAction;
}

/**
 * What a page file's `## Page` says a player sees and does. `shows` are the values beside the
 * board under their labels. The `buttons` have pictures, and the `controls`, under the board,
 * their names. `message` is the line that says how the game stands, null for a page without one.
 * `settings` are the options the player may start another game with, each between two numbers.
 * `moving` is how many milliseconds a picture slides for, or slides over each cell for, and the
 * condition under which any picture moves. `help` is a line under the board, "" for none.
 * `clock` is what `ticks` says: the milliseconds between ticks and, unless it always runs, the
 * condition it runs under. `leaving` is done when the player looks away. `overlay` covers the
 * board while the choice called `field` is one of its rows' words, with a text and, where a row
 * has them, a picture, a smaller line under the text and a button named for its label.
 */
export interface HywayPage {
  readonly title: string;
  readonly shows: readonly { readonly label: string; readonly source: HywayExpression }[];
  readonly buttons: readonly HywayPageButton[];
  readonly controls: readonly HywayPageButton[];
  readonly message: HywayExpression | null;
  readonly settings: readonly {
    readonly label: string;
    readonly option: string;
    readonly from: HywayExpression;
    readonly to: HywayExpression;
  }[];
  readonly keys: readonly PageAction[];
  readonly moving: {
    readonly ms: string;
    readonly isPerCell: boolean;
    readonly condition: HywayExpression | null;
  } | null;
  readonly help: string;
  readonly clock: {
    readonly delay: HywayExpression;
    readonly condition: HywayExpression | null;
  } | null;
  readonly leaving: {
    readonly action: HywayAction;
    readonly guard: HywaySentence["guard"];
  } | null;
  readonly overlay: {
    readonly field: string;
    readonly rows: readonly {
      readonly word: string;
      readonly picture: string;
      readonly text: HywayExpression;
      readonly detail: HywayExpression | null;
      readonly button: PageAction | null;
    }[];
  } | null;
}
