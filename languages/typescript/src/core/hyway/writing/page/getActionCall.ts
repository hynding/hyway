import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayAction } from "../../HywayAction.js";
import type { HywayExpression } from "../../HywayExpression.js";
import { getHostInputs } from "../engine/getHostInputs.js";
import type { HywayDone } from "../engine/HywayDone.js";
import { findChoiceWord } from "../findChoiceWord.js";
import { getTypeOf } from "../getTypeOf.js";
import { typeNames } from "../typeNames.js";
import { getEngineAction } from "./getEngineAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Input = HywayDone["inputs"][number];

/** Whether a value may be handed to an input: one of its choice's words, or a value of its type. */
const isFitting = (
  { scope }: HywayPagePlan,
  value: HywayExpression,
  { type }: Pick<Input, "type">,
): boolean => {
  const given = getTypeOf(scope, value);
  if (typeNames.isNumber(type)) return typeNames.isNumber(given);
  return given === type || findChoiceWord(scope, value, type) !== null;
};

/**
 * The call of what the engine does for an action. `given` are the types of what the page has for
 * one that says no values, by the names the written code calls them. Throws a RangeError when the
 * engine does no such thing, and when it takes anything else.
 */
export function getActionCall(
  plan: HywayPagePlan,
  { phrase, inputs }: HywayAction,
  given: Readonly<Record<string, string>>,
): string {
  const taken = getHostInputs(getEngineAction(plan, phrase));
  const isGiven =
    inputs.length === 0
      ? taken.map(({ type }) => type).join() === Object.values(given).join()
      : taken.length === inputs.length &&
        inputs.every((value, place) => isFitting(plan, value, taken[place] ?? { type: "" }));
  if (!isGiven) {
    const wanted = taken.length === 0 ? "nothing" : taken.map(({ type }) => type).join(", ");
    throw new RangeError(`hyway cannot do "${phrase}" there: it takes ${wanted}`);
  }
  const values =
    inputs.length === 0
      ? Object.keys(given)
      : inputs.map((value, place) => plan.expressions.getValue(value, taken[place]?.type ?? ""));
  return `engine.${toCamelCase(phrase)}(${values.join(", ")})`;
}
