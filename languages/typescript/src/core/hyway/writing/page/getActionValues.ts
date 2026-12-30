import type { HywayAction } from "../../HywayAction.js";
import type { HywayExpression } from "../../HywayExpression.js";
import { findChoiceWord } from "../findChoiceWord.js";
import { getTypeOf } from "../getTypeOf.js";
import { typeNames } from "../typeNames.js";
import { getActionInputs } from "./getActionInputs.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether a value may be handed to an input: one of its choice's words, or a value of its type. */
const isFitting = (
  { scope }: HywayPagePlan,
  value: HywayExpression,
  { type }: { readonly type: string },
): boolean => {
  const given = getTypeOf(scope, value);
  if (typeNames.isNumber(type)) return typeNames.isNumber(given);
  return given === type || findChoiceWord(scope, value, type) !== null;
};

/**
 * What an action is handed, as code. `given` are the types of what the page has for one that says
 * no values, by the names the written code calls them. Throws a RangeError when nothing does the
 * action, and when it takes anything else.
 */
export function getActionValues(
  plan: HywayPagePlan,
  { phrase, inputs }: HywayAction,
  given: Readonly<Record<string, string>>,
): string[] {
  const taken = getActionInputs(plan, phrase);
  const isGiven =
    inputs.length === 0
      ? taken.map(({ type }) => type).join() === Object.values(given).join()
      : taken.length === inputs.length &&
        inputs.every((value, place) => isFitting(plan, value, taken[place] ?? { type: "" }));
  if (!isGiven) {
    const wanted = taken.length === 0 ? "nothing" : taken.map(({ type }) => type).join(", ");
    throw new RangeError(`hyway cannot do "${phrase}" there: it takes ${wanted}`);
  }
  return inputs.length === 0
    ? Object.keys(given)
    : inputs.map((value, place) => plan.expressions.getValue(value, taken[place]?.type ?? ""));
}
