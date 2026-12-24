import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getGame } from "./writing/getGame.js";
import { getRustStepsCode } from "./writing/steps/getRustStepsCode.js";
import { getTypeScriptStepsCode } from "./writing/steps/getTypeScriptStepsCode.js";

/**
 * A game's step definitions in `language`: one per step of its game file's `## Steps`, in
 * that order, under what they import. A placeholder's type is the one its step's lines fix;
 * a text the step reads is read by the game's parsing module (`getHywayParsingCode`), and
 * what the steps share is in its world (`getHywayWorldCode`). The code is not laid out:
 * its language's formatter does that. Throws a RangeError for a step line hyway cannot
 * write yet, for a placeholder whose type no line fixes, and for a value a scenario cannot
 * write yet.
 */
export function getHywayStepsCode(sources: HywaySources, language: HywayLanguage): string {
  const game = getGame(sources, language);
  return language === "rust" ? getRustStepsCode(game) : getTypeScriptStepsCode(game);
}
