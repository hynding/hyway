import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getGame } from "./writing/getGame.js";
import { getRustParsingCode } from "./writing/steps/getRustParsingCode.js";
import { getTypeScriptParsingCode } from "./writing/steps/getTypeScriptParsingCode.js";

/**
 * A game's parsing module in `language`: the functions its step definitions name to read a
 * value from the text a scenario writes it as, and to write one that way. It may hold a
 * reader of the options table, a reader and a writer per choice, a writer of the events
 * (by kind) and a reader and a writer per type a step gives a pattern (`written "x,y"`).
 * The code is not laid out. Throws a RangeError for whatever `getHywayStepsCode` throws
 * one for, for an option that is neither a number nor a yes or no, and for a pattern whose
 * fields are not parted by one text.
 */
export function getHywayParsingCode(sources: HywaySources, language: HywayLanguage): string {
  const game = getGame(sources, language);
  return language === "rust" ? getRustParsingCode(game) : getTypeScriptParsingCode(game);
}
