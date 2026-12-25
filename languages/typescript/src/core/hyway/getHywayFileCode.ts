import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getGame } from "./writing/getGame.js";
import { getRustFileCode } from "./writing/getRustFileCode.js";
import { getTypeScriptFileCode } from "./writing/getTypeScriptFileCode.js";

/**
 * A game's whole module in `language`: its description, what it imports from the wrapped
 * exports its code names, the types its game file defines (choices, options with their
 * defaults, events and state) and every creation, transition, function and predicate of its
 * topics, in the order its layout's `topics` gives, or the order given where it does not say.
 * The code is not laid out: its language's formatter does that. Throws a RangeError for
 * whatever `getHywayItemCode` throws one for, for an option with no default and for a topic
 * the layout lists that is not among the sources.
 */
export function getHywayFileCode(sources: HywaySources, language: HywayLanguage): string {
  const game = getGame(sources, language);
  return language === "rust" ? getRustFileCode(game) : getTypeScriptFileCode(game);
}
