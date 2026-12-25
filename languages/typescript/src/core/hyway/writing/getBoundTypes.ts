import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayRule } from "../HywayRule.js";
import { getCallInputs } from "./getCallInputs.js";
import { getProvidedType } from "./getProvidedType.js";
import { typeNames } from "./typeNames.js";

type Call = Pick<Extract<HywayExpression, { kind: "call" }>, "inputs" | "rules">;
/** Gives the type of a value while each of `names` holds the type beside it. */
type GetType = (
  value: HywayExpression,
  names: readonly { readonly name: string; readonly type: string }[],
) => string;

/** A word that stands for any one type: `<item>`. */
const PLACEHOLDER = /<[^>]+>/;

const getEscaped = (text: string): string => text.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** What `expected`'s placeholder stands for where the type is `actual`; null when it has none. */
const findBinding = (expected: string, actual: string): [string, string] | null => {
  const [placeholder = ""] = PLACEHOLDER.exec(expected) ?? [];
  if (placeholder === "" || actual === "" || PLACEHOLDER.test(actual)) return null;
  const pattern = expected.split(placeholder).map(getEscaped).join("(.+)");
  const [, bound = ""] = new RegExp(`^${pattern}$`).exec(actual) ?? [];
  return bound === "" ? null : [placeholder, bound];
};

/** The type a rule gives, worked out while the names it gives things hold their types. */
const getRuleType = (rule: HywayRule, type: string, getType: GetType): string => {
  if (rule.word !== null) return typeNames.yesOrNo;
  const { taken } = typeNames.getRule(type);
  return getType(
    rule.value,
    rule.items.map((name, place) => ({ name, type: taken[place] ?? "" })),
  );
};

/**
 * The types of a call of `item`: of each of its inputs in order, and of what it provides, with
 * each word that stands for any type (`<item>`) replaced by the type the call hands it for.
 */
export function getBoundTypes(
  item: HywayItem,
  call: Call,
  getType: GetType,
): { readonly inputs: readonly string[]; readonly provides: string } {
  const bindings = new Map<string, string>();
  const getBound = (type: string): string =>
    [...bindings].reduce((bound, [placeholder, held]) => bound.replaceAll(placeholder, held), type);
  const expected = item.inputs.map((input) => input.type);
  if ([...expected, getProvidedType(item)].some((type) => PLACEHOLDER.test(type))) {
    getCallInputs(item, call.inputs, call.rules).forEach((input, index) => {
      const type = getBound(expected[index] ?? "");
      const binding =
        input.kind === "rule"
          ? findBinding(typeNames.getRule(type).provides, getRuleType(input, type, getType))
          : findBinding(type, getType(input, []));
      if (binding !== null) bindings.set(...binding);
    });
  }
  return { inputs: expected.map(getBound), provides: getBound(getProvidedType(item)) };
}
