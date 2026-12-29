import type { HywayPageButton } from "../HywayPageButton.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedAction } from "./getParsedAction.js";
import { getParsedExpression } from "./getParsedExpression.js";

type Said = Pick<HywayPageButton, "answer" | "kept" | "played" | "instead">;

const NOTHING_SAID: Said = { answer: null, kept: null, played: null, instead: null };

/** What a button may say after its action, each with what it reads of the button. */
const ENDINGS: readonly (readonly [RegExp, (captures: readonly string[]) => Partial<Said>])[] = [
  [/^(.+), answered by ([^,]+)$/, ([answer = ""]) => ({ answer })],
  [/^(.+), kept as _([^_]+)_$/, ([kept = ""]) => ({ kept })],
  [
    /^(.+), played by ([^,]+) every (\d+) ms$/,
    ([phrase = "", ms = ""]) => ({ played: { phrase, ms } }),
  ],
  // Last, since its condition would take the other endings for a part of itself.
  [
    /^(.+?), shown as (.+?) when (.+)$/,
    ([picture = "", condition = ""]) => ({
      instead: { picture, condition: getParsedExpression(condition) },
    }),
  ],
];

/** The text before the last ending and what that ending says; null when there is none. */
const findEnding = (text: string): { rest: string; said: Partial<Said> } | null => {
  for (const [pattern, read] of ENDINGS) {
    const [rest, ...captures] = getCaptures(pattern, text) ?? [];
    if (rest !== undefined) return { rest, said: read(captures) };
  }
  return null;
};

/**
 * Reads what a button does: an action, which may go on with `answered by <item>`, `kept as
 * _name_`, `played by <action> every <number> ms` and `shown as <picture> when <condition>`, in any order.
 */
export function getParsedPageButton(name: string, value: string): HywayPageButton {
  let text = value;
  let said = NOTHING_SAID;
  for (let ending = findEnding(text); ending !== null; ending = findEnding(text)) {
    text = ending.rest;
    said = { ...said, ...ending.said };
  }
  return { name, action: getParsedAction(text), ...said };
}
