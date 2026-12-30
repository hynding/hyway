import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getGame } from "./writing/getGame.js";
import { getItemCode } from "./writing/getItemCode.js";

/**
 * The code of the item called `phrase`, written in `language` with its doc comment. Writes
 * transitions, functions and predicates made of `give`, `add`, `set`, `stop`, `let`, `do`,
 * `emit` and `when` blocks. A line too long for the language's formatter is left for the
 * formatter to lay out. Throws a RangeError for an item, a name or a wrapped export it cannot
 * find, for a change the state's types do not allow, and for what it cannot write yet.
 */
export function getHywayItemCode(
  sources: HywaySources,
  phrase: string,
  language: HywayLanguage,
): string {
  return getItemCode(getGame(sources, language), phrase);
}
