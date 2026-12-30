import type { HywayAction } from "./HywayAction.js";
import type { HywayExpression } from "./HywayExpression.js";

/**
 * A button of a page and what it does. One with a picture has `icon <name>`, or while its
 * `instead` holds the one named there. One with an `answer` asks the engine something instead, and
 * shows what the page's item of that name makes of what it gives back. The page may keep what it
 * was given under the name `kept` until the next action, and may have the engine do something for
 * each item of it, one after another, as `played` says.
 */
export interface HywayPageButton {
  readonly name: string;
  readonly action: HywayAction;
  readonly answer: string | null;
  readonly kept: string | null;
  readonly played: { readonly phrase: string; readonly ms: string } | null;
  readonly instead: { readonly picture: string; readonly condition: HywayExpression } | null;
}
