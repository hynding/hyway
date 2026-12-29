import type { HywayExpression } from "./HywayExpression.js";
import type { HywaySentence } from "./HywaySentence.js";

/** A name on the page, such as a button's or a key's, and what of the engine it does. */
interface PageAction {
  readonly name: string;
  readonly action: string;
}

/**
 * What a page file's `## Page` says a player sees and does. `shows` are the values beside the
 * board under their labels. A button has the picture `icon <name>`, or while its `instead`
 * holds the one named there. A button with an `answer` asks the engine something, and shows what
 * the page's item of that name makes of what it gives back. `moving` is how many milliseconds a
 * picture slides for, or slides over each cell for, and the condition under which any picture
 * moves. `help` is a line under the board, "" for none. `clock` is what `ticks` says: the milliseconds between ticks and,
 * unless it always runs, the condition it runs under. `leaving` is done when the player looks
 * away. `overlay` covers the board while the choice called `field` is one of its rows' words,
 * with a text and, where a row has one, a button named for its label.
 */
export interface HywayPage {
  readonly title: string;
  readonly shows: readonly { readonly label: string; readonly source: HywayExpression }[];
  readonly buttons: readonly (PageAction & {
    readonly answer: string | null;
    readonly instead: { readonly picture: string; readonly condition: HywayExpression } | null;
  })[];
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
    readonly action: string;
    readonly guard: HywaySentence["guard"];
  } | null;
  readonly overlay: {
    readonly field: string;
    readonly rows: readonly {
      readonly word: string;
      readonly picture: string;
      readonly text: HywayExpression;
      readonly button: PageAction | null;
    }[];
  } | null;
}
