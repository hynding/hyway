import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";

/** `But refuses when condition with "message"`, or one more after `And`. */
const REFUSES = /^(?:But refuses|And) (when|unless) (.+) with "([^"]*)"$/;
/** `refuse with "message" when condition`, among an item's sentences. */
const REFUSE = /^refuse with "([^"]*)"(?: (when|unless) (.+))?$/;
/** What stands in braces in a message is an expression, whose value takes its place. */
const HELD = /\{([^}]+)\}/;

/** The texts of a message and the expressions between them; splitting leaves them by turns. */
const getMessage = (text: string): (string | HywayExpression)[] =>
  text
    .split(HELD)
    .map((part, place) => (place % 2 === 0 ? part : getParsedExpression(part)))
    .filter((part) => part !== "");

/**
 * Reads a line that refuses what the item was given: `But refuses when ... with "..."` before
 * its `Then`, or `refuse with "..." when ...` among its sentences. Null for any other line.
 */
export function findParsedRefusal(line: string): HywaySentence | null {
  const [firstWord, firstCondition, firstMessage] = getCaptures(REFUSES, line) ?? [];
  const [lastMessage, lastWord, lastCondition] = getCaptures(REFUSE, line) ?? [];
  const word = firstWord ?? lastWord;
  const condition = firstCondition ?? lastCondition ?? "";
  const message = firstMessage ?? lastMessage;
  if (message === undefined) return null;
  const isGuarded = word === "when" || word === "unless";
  return {
    kind: "refuse",
    message: getMessage(message),
    text: line,
    guard: isGuarded ? { word, condition: getParsedExpression(condition) } : null,
  };
}
