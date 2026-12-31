import type { HywayAction } from "./HywayAction.js";
import type { HywayExpression } from "./HywayExpression.js";
import type { HywayPageButton } from "./HywayPageButton.js";
import type { HywayPageSetting } from "./HywayPageSetting.js";
import type { HywaySentence } from "./HywaySentence.js";

/** Something the page has the engine do, and the condition under which it does. */
interface GuardedAction {
  readonly action: HywayAction;
  readonly guard: HywaySentence["guard"];
}

/**
 * What a page file's `## Page` says a player sees and does. `shows` are the values beside the
 * board under their labels. The `buttons` have pictures, and the `controls`, under the board,
 * their names. `message` is the line that says how the game stands, null for a page without one.
 * `settings` are the options the player may start another game with, and `address` those the page's
 * address may set, or "settings" alone for all of them. `step` is the page's own transition that
 * takes in each event once it has played out, and `margin` how many cells show around the board, ""
 * for none. A key may do something only under a condition.
 * `moving` is how many milliseconds a picture slides for, or slides over each cell for, and the
 * condition under which any picture moves. `help` is a line under the board, "" for none.
 * `clock` is what `ticks` says and, unless it always runs, the condition it runs under. A waiting
 * one lets `amount` milliseconds pass after each tick, and a steady one ticks as often each second.
 * `leaving` is done when the player looks away, and `pointing` when the player points at a place on
 * the board, which it is handed. `overlay` covers the board while the choice
 * called `field` is one of its rows' words and its guard holds, with a text and, where a row has
 * them, a picture, a smaller line under the text and a button named for its label. `guide` is the
 * cards under the overlay's text while its own guard holds: a picture, a key and what it does.
 */
export interface HywayPage {
  readonly title: string;
  readonly shows: readonly { readonly label: string; readonly source: HywayExpression }[];
  readonly buttons: readonly HywayPageButton[];
  readonly controls: readonly HywayPageButton[];
  readonly message: HywayExpression | null;
  readonly settings: readonly HywayPageSetting[];
  readonly address: readonly string[];
  readonly step: string;
  readonly margin: string;
  readonly keys: readonly ({ readonly name: string } & GuardedAction)[];
  readonly moving: {
    readonly ms: string;
    readonly isPerCell: boolean;
    readonly condition: HywayExpression | null;
  } | null;
  readonly help: string;
  readonly clock: {
    readonly pace: "waiting" | "steady";
    readonly amount: HywayExpression;
    readonly condition: HywayExpression | null;
  } | null;
  readonly leaving: GuardedAction | null;
  readonly pointing: GuardedAction | null;
  readonly overlay: {
    readonly field: string;
    readonly guard: HywaySentence["guard"];
    readonly rows: readonly {
      readonly word: string;
      readonly picture: string;
      readonly text: HywayExpression;
      readonly detail: HywayExpression | null;
      readonly button: { readonly name: string; readonly action: HywayAction } | null;
    }[];
  } | null;
  readonly guide: {
    readonly guard: HywaySentence["guard"];
    readonly cards: readonly {
      readonly picture: string;
      readonly key: string;
      readonly text: string;
    }[];
  } | null;
}
