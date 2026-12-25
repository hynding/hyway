import type { HywayRule } from "../HywayRule.js";
import { typeNames } from "./typeNames.js";

/** What a rule is asked about, by the name it gives each thing, and the type of what it gives. */
interface RuleShape {
  readonly items: readonly { readonly name: string; readonly type: string }[];
  readonly provides: string;
}

/**
 * The shape of `rule` where a `type` (`rule of count giving yes or no`) is expected. Throws a
 * RangeError when it names more or fewer things than it is asked about, or answers yes or no
 * where another value is wanted.
 */
export function getRuleShape(rule: HywayRule, type: string): RuleShape {
  const { taken, provides } = typeNames.getRule(type);
  const isStrayAnswer = rule.word !== null && provides !== typeNames.yesOrNo;
  if (rule.items.length !== taken.length || isStrayAnswer) {
    throw new RangeError(`hyway cannot write the rule "${rule.name}": it is not a ${type}`);
  }
  return { items: rule.items.map((name, place) => ({ name, type: taken[place] ?? "" })), provides };
}
