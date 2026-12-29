import type { HywayPageButton } from "../../HywayPageButton.js";
import { getFound } from "../getFound.js";
import { isStateless } from "../isStateless.js";
import { typeNames } from "../typeNames.js";
import { getAsked } from "./getAsked.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * The text that the page's item a button is answered by makes of what the engine works out, which
 * the written code has in `given`. Throws a RangeError for a question the engine does not work out,
 * and for an answer that is no item of the page which makes a text of it.
 */
export function getAnswerCall(
  { file, engine, kept, scope, expressions }: HywayPagePlan,
  { action, answer, name }: HywayPageButton,
  given: string,
): string {
  if (answer === null) {
    throw new RangeError(`hyway cannot show what "${name}" asks: it says no "answered by"`);
  }
  const { type } = getAsked(engine, action.phrase);
  const item = getFound(
    file.items.find(({ phrase }) => phrase === answer),
    `"${answer}" among the page's own items`,
  );
  const taken = item.inputs.map((input) => input.type);
  if (item.provides !== typeNames.text || taken.join() !== type) {
    throw new RangeError(
      `hyway cannot answer "${action.phrase}" by "${answer}": it must take ${type} and provide text`,
    );
  }
  const snapshot = kept === null ? "engine.snapshot()" : "getView()";
  const values = isStateless(scope, item) ? [given] : [snapshot, given];
  return `${expressions.getItemName(item)}(${values.join(", ")})`;
}
