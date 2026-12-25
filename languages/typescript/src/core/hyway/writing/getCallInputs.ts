import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayRule } from "../HywayRule.js";
import { typeNames } from "./typeNames.js";

type Inputs = readonly HywayExpression[];

/**
 * What a call hands `item`, in the order of the item's inputs: the values it names one after
 * another, with each rule under it in the place of the input it is handed as. Throws a
 * RangeError when the item takes a rule the call does not have, or the other way round.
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
  return handed;
}
