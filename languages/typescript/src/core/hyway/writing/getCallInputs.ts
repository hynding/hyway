import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayRule } from "../HywayRule.js";
import { typeNames } from "./typeNames.js";

type Inputs = readonly HywayExpression[];

/** What refuses a call with too many or too few inputs, as one whose inner call has no parentheses. */
const getCountProblem = (phrase: string, given: number, taken: number): string => {
  const counted = `${String(given)} ${given === 1 ? "input" : "inputs"}`;
  return `hyway cannot call "${phrase}" with ${counted}: it takes ${String(taken)}. If one of them is a call, put it in parentheses`;
};

/**
 * What a call hands `item`, in the order of the item's inputs: the values it names one after
 * another, with each rule under it in the place of the input it is handed as. Throws a
 * RangeError when the item takes a rule the call does not have, or the other way round, or
 * when it takes more or fewer values.
 */
export function getCallInputs(
  item: HywayItem | undefined,
  inputs: Inputs,
  rules: readonly HywayRule[],
): (HywayExpression | HywayRule)[] {
  const expected = item?.inputs ?? [];
  const phrase = item?.phrase ?? "";
  const taken = expected.filter(({ type }) => typeNames.isRule(type)).map(({ name }) => name);
  const stray = rules.find(({ name }) => !taken.includes(name));
  if (stray !== undefined) {
    const problem = `the rule "${stray.name}": it takes no such rule`;
    throw new RangeError(`hyway cannot hand "${phrase}" ${problem}`);
  }
  const handed: (HywayExpression | HywayRule)[] = [...inputs];
  for (const name of taken) {
    const rule = rules.find((candidate) => candidate.name === name);
    if (rule === undefined) {
      throw new RangeError(`hyway cannot call "${phrase}" without its rule "${name}"`);
    }
    const place = expected.findIndex((input) => input.name === name);
    handed.splice(place, 0, rule);
  }
  if (item !== undefined && handed.length !== expected.length) {
    throw new RangeError(getCountProblem(phrase, inputs.length, expected.length - taken.length));
  }
  return handed;
}
